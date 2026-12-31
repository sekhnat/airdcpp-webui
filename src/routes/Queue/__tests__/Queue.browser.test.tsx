import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';

import { renderDataRoutes } from '@/tests/render/test-renderers';

import { initCommonDataMocks } from '@/tests/mocks/mock-data-common';

import { getMockServer, MockServer } from '@/tests/mocks/mock-server';
import { installTableMocks } from '@/tests/mocks/mock-table';
import QueueConstants from '@/constants/QueueConstants';
import Queue from '../components/Queue';
import {
  QueueBundleBadSourceListResponse,
  QueueBundleRunningResponse,
  QueueBundlesListResponse,
  QueueBundleSourceListResponse,
} from '@/tests/mocks/api/queue-bundles';
import { waitFor } from '@testing-library/dom';
import { clickButton, navigateToUrl, waitForUrl } from '@/tests/helpers/test-helpers';
import { clickMenuItem, clickSubMenu, openMenu } from '@/tests/helpers/test-menu-helpers';
import { setupUserEvent } from '@/tests/helpers/test-form-helpers';
import { installActionMenuMocks } from '@/components/action-menu/__tests__/test-action-menu-helpers';
import MenuConstants from '@/constants/MenuConstants';
import { QueueFilesListResponse } from '@/tests/mocks/api/queue-files';

describe('Queue layout', () => {
  let server: MockServer;

  beforeEach(() => {
    server =
      getMockServer(
        /*{
      loggerOptions: {
        logLevel: 'verbose',
      },
    }*/
      );
  });

  afterEach(() => {
    server.stop();
  });

  const getSocket = async () => {
    const commonData = await initCommonDataMocks(
      server /*, {
      socketOptions: {
        logLevel: 'verbose',
      },
    }*/,
    );

    // Tables
    const bundleTableMocks = installTableMocks(QueueBundlesListResponse, {
      server,
      moduleUrl: QueueConstants.MODULE_URL,
      viewName: QueueConstants.BUNDLE_VIEW_ID,
    });

    const fileTableMocks = installTableMocks(QueueFilesListResponse, {
      server,
      moduleUrl: QueueConstants.MODULE_URL,
      viewName: QueueConstants.FILE_VIEW_ID,
    });

    // Bundle dialog
    server.addRequestHandler(
      'GET',
      `queue/bundles/${QueueBundleRunningResponse.id}`,
      QueueBundleRunningResponse,
    );

    // Sources
    server.addRequestHandler(
      'GET',
      `queue/bundles/${QueueBundleRunningResponse.id}/sources`,
      QueueBundleSourceListResponse,
    );

    server.addRequestHandler(
      'GET',
      `queue/bundles/${QueueBundleRunningResponse.id}/sources/bad`,
      QueueBundleBadSourceListResponse,
    );

    installActionMenuMocks(MenuConstants.QUEUE_BUNDLE, [], server);

    server.addSubscriptionHandler(
      QueueConstants.MODULE_URL,
      QueueConstants.BUNDLE_SOURCES,
    );

    return { commonData, server, bundleTableMocks, fileTableMocks };
  };

  const renderLayout = async () => {
    const { commonData, server, ...other } = await getSocket();

    const QueueLayoutTest = () => {
      return <Queue />;
    };

    const routes = [
      {
        index: true,
        Component: () => <div>Index page</div>,
      },
      {
        path: '/queue/*',
        Component: QueueLayoutTest,
      },
    ];

    const renderData = renderDataRoutes(routes, commonData, {
      routerProps: { initialEntries: ['/queue'] },
    });

    const userEvent = setupUserEvent();
    return { ...renderData, ...other, ...commonData, server, userEvent };
  };

  test('should render', async () => {
    const { getByRole, queryByText, router } = await renderLayout();

    await waitFor(() => expect(getByRole('grid')).toBeTruthy());

    const bundle = QueueBundleRunningResponse;
    await waitFor(() => expect(queryByText(bundle.name)).toBeTruthy());

    await navigateToUrl('/', router);
  });

  test('should open bundle files dialog', async () => {
    const { getByRole, queryByText, router } = await renderLayout();

    await waitFor(() => expect(getByRole('grid')).toBeTruthy());

    const bundle = QueueBundleRunningResponse;
    await waitFor(() => expect(queryByText(bundle.name)).toBeTruthy());

    const contentCaption = bundle.type.str;
    clickButton(contentCaption, getByRole);

    await waitFor(() => expect(getByRole('dialog')).toBeTruthy());

    const file = QueueFilesListResponse[0];
    await waitFor(() => expect(queryByText(file.name)).toBeTruthy());

    clickButton('Close', getByRole);
    await waitForUrl('/queue', router);

    await navigateToUrl('/', router);
  });

  test('should open bundle sources dialog', async () => {
    const { getByRole, queryByText, router, userEvent } = await renderLayout();

    const badSource = QueueBundleBadSourceListResponse[0];
    const onReadd = vi.fn();
    server.addRequestHandler(
      'POST',
      `queue/bundles/${QueueBundleRunningResponse.id}/sources/bad/${badSource.user.cid}/readd`,
      undefined,
      onReadd,
    );

    await waitFor(() => expect(getByRole('grid')).toBeTruthy());

    const bundle = QueueBundleRunningResponse;
    await waitFor(() => expect(queryByText(bundle.name)).toBeTruthy());

    const contentCaption = bundle.sources.str;
    clickButton(contentCaption, getByRole);

    await waitFor(() => expect(getByRole('dialog')).toBeTruthy());

    const source = QueueBundleSourceListResponse[0];
    await waitFor(() => expect(queryByText(source.user.nicks)).toBeTruthy());

    expect(queryByText(badSource.error)).toBeTruthy();
    await userEvent.click(getByRole('button', { name: 'Re-add' }));
    await waitFor(() => expect(onReadd).toHaveBeenCalledTimes(1));

    clickButton('Close', getByRole);
    await waitForUrl('/queue', router);

    await navigateToUrl('/', router);
  });

  test('should pause bundles for a period', async () => {
    const bundle = QueueBundleRunningResponse;
    const onPriority = vi.fn();
    server.addRequestHandler(
      'POST',
      `queue/bundles/${bundle.id}/priority`,
      undefined,
      onPriority,
    );

    const renderData = await renderLayout();
    const { findByText, router } = renderData;
    await findByText(bundle.name);

    await openMenu(bundle.name, renderData);
    const { clickSubMenuItem } = await clickSubMenu('Pause for', renderData);
    await clickSubMenuItem('4 hours');

    await waitFor(() => expect(onPriority).toHaveBeenCalledTimes(1));
    const { priority, resume_time } = onPriority.mock.calls[0][0].data;
    expect(priority).toBe(0);
    expect(Math.abs(resume_time - (Date.now() / 1000 + 4 * 60 * 60))).toBeLessThan(60);

    await navigateToUrl('/', router);
  });

  test('should run actions for selected bundles', async () => {
    const [bundle1, bundle2] = QueueBundlesListResponse;

    const onRecheck1 = vi.fn();
    server.addErrorHandler(
      'POST',
      `queue/bundles/${bundle1.id}/recheck`,
      'Being rechecked already',
      409,
      onRecheck1,
    );
    const onRecheck2 = vi.fn();
    server.addRequestHandler(
      'POST',
      `queue/bundles/${bundle2.id}/recheck`,
      undefined,
      onRecheck2,
    );

    const renderData = await renderLayout();
    const { findByRole, queryByText, findByText, router, userEvent } = renderData;
    await findByText(bundle1.name);
    expect(queryByText(/^Selected/)).toBeNull();

    for (const { name } of [bundle1, bundle2]) {
      const checkbox = await findByRole('checkbox', { name: `Select ${name}` });
      await userEvent.click(checkbox);
      expect(checkbox).toBeChecked();
    }

    // Failures should not prevent the action from being run for other bundles
    await openMenu('Selected (2)...', renderData);
    await clickMenuItem('Recheck integrity', renderData);
    await waitFor(() => expect(onRecheck1).toHaveBeenCalledTimes(1));
    await waitFor(() => expect(onRecheck2).toHaveBeenCalledTimes(1));

    await userEvent.click(await findByRole('button', { name: 'Clear selection' }));
    await waitFor(() => expect(queryByText(/^Selected/)).toBeNull());

    await navigateToUrl('/', router);
  });
});
