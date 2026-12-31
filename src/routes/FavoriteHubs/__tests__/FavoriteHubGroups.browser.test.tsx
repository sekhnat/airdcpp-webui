import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { waitFor } from '@testing-library/dom';

import { renderDataRoutes } from '@/tests/render/test-renderers';
import { VIEW_FIXED_HEIGHT } from '@/tests/render/test-containers';
import { initCommonDataMocks } from '@/tests/mocks/mock-data-common';
import { getMockServer, MockServer } from '@/tests/mocks/mock-server';
import { installTableMocks } from '@/tests/mocks/mock-table';
import {
  FavoriteHubGroupListResponse,
  FavoriteHubGroupResponse,
  FavoriteHubListResponse,
} from '@/tests/mocks/api/favorite-hubs';
import {
  navigateToUrl,
  waitExpectRequestToMatchSnapshot,
  waitForUrl,
} from '@/tests/helpers/test-helpers';
import { setInputFieldValues, setupUserEvent } from '@/tests/helpers/test-form-helpers';
import { clickMenuItem, openMenu } from '@/tests/helpers/test-menu-helpers';
import FavoriteHubConstants from '@/constants/FavoriteHubConstants';

import FavoriteHubs from '../components/FavoriteHubs';

describe('Favorite hub groups', () => {
  let server: MockServer;

  beforeEach(() => {
    server = getMockServer();
  });

  afterEach(() => {
    server.stop();
  });

  const renderLayout = async () => {
    const commonData = await initCommonDataMocks(server);
    const groupUrl = `${FavoriteHubConstants.GROUPS_URL}/${FavoriteHubGroupResponse.id}`;

    installTableMocks(FavoriteHubListResponse, {
      server,
      moduleUrl: FavoriteHubConstants.MODULE_URL,
      viewName: FavoriteHubConstants.VIEW_ID,
    });

    const onCreated = vi.fn();
    const onUpdated = vi.fn();
    const onRemoved = vi.fn();
    server.addRequestHandler(
      'GET',
      FavoriteHubConstants.GROUPS_URL,
      FavoriteHubGroupListResponse,
    );
    server.addRequestHandler('GET', groupUrl, FavoriteHubGroupResponse);
    server.addRequestHandler(
      'POST',
      FavoriteHubConstants.GROUPS_URL,
      FavoriteHubGroupResponse,
      onCreated,
    );
    server.addRequestHandler('PATCH', groupUrl, FavoriteHubGroupResponse, onUpdated);
    server.addRequestHandler('DELETE', groupUrl, undefined, onRemoved);

    const groupsUpdated = server.addSubscriptionHandler(
      FavoriteHubConstants.MODULE_URL,
      FavoriteHubConstants.GROUPS_UPDATED,
    );

    const routes = [
      {
        index: true,
        Component: () => <div>Index page</div>,
      },
      {
        path: '/favorite-hubs/*',
        Component: () => <FavoriteHubs />,
      },
    ];

    const renderData = renderDataRoutes(routes, commonData, {
      routerProps: { initialEntries: ['/favorite-hubs'] },
      viewType: VIEW_FIXED_HEIGHT,
    });

    const userEvent = setupUserEvent();
    await navigateToUrl('/favorite-hubs/groups', renderData.router);
    await renderData.findByRole('dialog');
    return { ...renderData, userEvent, onCreated, onUpdated, onRemoved, groupsUpdated };
  };

  test('should create groups', async () => {
    const renderData = await renderLayout();
    const { findByText, getByRole, getByLabelText, router, userEvent, onCreated } =
      renderData;

    await userEvent.click(getByRole('button', { name: 'Add group' }));
    await findByText('Add favorite hub group');

    await setInputFieldValues(
      { getByLabelText, userEvent },
      { Name: 'New group', 'Nick (optional)': 'group nick' },
    );
    await userEvent.click(getByRole('button', { name: 'Save' }));

    await waitExpectRequestToMatchSnapshot(onCreated);
    await waitForUrl('/favorite-hubs', router);
    await navigateToUrl('/', router);
  });

  test('should edit groups', async () => {
    const renderData = await renderLayout();
    const { findByText, getByRole, getByLabelText, router, userEvent, onUpdated } =
      renderData;

    await openMenu(FavoriteHubGroupResponse.name, renderData);
    await clickMenuItem('Edit', renderData);
    await findByText('Edit favorite hub group');

    await setInputFieldValues({ getByLabelText, userEvent }, { Name: 'Renamed' });
    await userEvent.click(getByRole('button', { name: 'Save' }));

    // Only changed fields should be sent
    await waitExpectRequestToMatchSnapshot(onUpdated);
    await waitForUrl('/favorite-hubs', router);
    await navigateToUrl('/', router);
  });

  test('should remove groups', async () => {
    const renderData = await renderLayout();
    const { findByRole, queryByText, router, userEvent, onRemoved, groupsUpdated } =
      renderData;

    await openMenu(FavoriteHubGroupResponse.name, renderData);
    await clickMenuItem('Remove', renderData);
    await userEvent.click(await findByRole('button', { name: 'Remove group' }));
    await waitFor(() => expect(onRemoved).toHaveBeenCalledTimes(1));

    groupsUpdated.fire([]);
    await waitFor(() => expect(queryByText(FavoriteHubGroupResponse.name)).toBeNull());

    await navigateToUrl('/', router);
  });
});
