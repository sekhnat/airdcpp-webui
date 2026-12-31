import * as React from 'react';

import * as API from '@/types/api';
import * as UI from '@/types/ui';

import Button from '@/components/semantic/Button';
import Input from '@/components/semantic/Input';
import IconConstants from '@/constants/IconConstants';
import NotificationActions from '@/actions/NotificationActions';
import { useSocket } from '@/context/SocketContext';
import { searchFilelist } from '@/services/api/FilelistApi';

interface FilelistSearchProps {
  filelist: API.FilelistSession;
  sessionT: UI.ModuleTranslator;
  onChangeDirectory: (path: string) => void;
}

interface SearchState {
  paths: string[];
  index: number;
}

// Finds directories containing matching items and allows browsing through them
const FilelistSearch: React.FC<FilelistSearchProps> = ({
  filelist,
  sessionT,
  onChangeDirectory,
}) => {
  const socket = useSocket();
  const [pattern, setPattern] = React.useState('');
  const [searching, setSearching] = React.useState(false);
  const [results, setResults] = React.useState<SearchState | null>(null);

  const mounted = React.useRef(true);
  React.useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  const showResult = (paths: string[], index: number) => {
    setResults({ paths, index });
    onChangeDirectory(paths[index]);
  };

  const search = async () => {
    setSearching(true);
    setResults(null);

    try {
      const { paths, timed_out } = await searchFilelist(filelist, pattern, socket);
      if (!mounted.current) {
        return;
      }

      if (paths.length) {
        showResult(paths, 0);
      } else {
        NotificationActions.info({
          title: sessionT.translate('No results found'),
          message: timed_out
            ? sessionT.t('searchTimedOut', 'The user did not respond to the search')
            : undefined,
        });
      }
    } catch (e) {
      if (mounted.current) {
        NotificationActions.apiError(sessionT.translate('Search failed'), e);
      }
    } finally {
      if (mounted.current) {
        setSearching(false);
      }
    }
  };

  const onSubmit = (evt: React.FormEvent) => {
    evt.preventDefault();
    if (pattern && !searching) {
      search();
    }
  };

  return (
    <form className="filelist-search" onSubmit={onSubmit} role="search">
      <Input
        className="mini"
        placeholder={sessionT.translate('Search from the list...')}
        value={pattern}
        onChange={(evt) => {
          setPattern(evt.target.value);
          setResults(null);
        }}
      >
        <Button
          type="submit"
          className="mini"
          icon={IconConstants.SEARCH}
          caption=""
          aria-label={sessionT.translate('Search')}
          loading={searching}
          disabled={!pattern}
        />
      </Input>
      {!!results && (
        <>
          <Button
            type="button"
            className="mini"
            icon="angle left"
            caption=""
            aria-label={sessionT.translate('Previous result')}
            disabled={results.index === 0}
            onClick={() => showResult(results.paths, results.index - 1)}
          />
          <span className="result-position">
            {`${results.index + 1} / ${results.paths.length}`}
          </span>
          <Button
            type="button"
            className="mini"
            icon="angle right"
            caption=""
            aria-label={sessionT.translate('Next result')}
            disabled={results.index === results.paths.length - 1}
            onClick={() => showResult(results.paths, results.index + 1)}
          />
        </>
      )}
    </form>
  );
};

export default FilelistSearch;
