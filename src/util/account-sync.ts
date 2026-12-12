import rmgRuntime, { logger } from '@railmapgen/rmg-runtime';
import type { Dispatch } from '@reduxjs/toolkit';
import { SUBSCRIPTION_REDEEMED } from '../constants/subscription';
import {
    type ActiveSubscriptions,
    defaultActiveSubscriptions,
    setActiveSubscriptions,
    setState,
    setToken,
} from '../redux/account/account-slice';

export interface APISubscription {
    type: 'RMP' | 'RMP_CLOUD' | 'RMP_EXPORT';
    expires: string;
}

interface AccountSyncOptions {
    onCloudSubscription?: () => void;
}

export const fetchLoginStateAndSubscriptions = async (
    dispatch: Dispatch,
    _token: string,
    { onCloudSubscription }: AccountSyncOptions = {}
) => {
    dispatch(setState('subscriber'));
    dispatch(setActiveSubscriptions(structuredClone(defaultActiveSubscriptions)));
    onCloudSubscription?.();
    logger.debug('Local-only mode: subscription checks are disabled');
};

/**
 * Watch the localStorage change and update the login state and token.
 */
export const onLocalStorageChangeRMT = (store: { dispatch: Dispatch }, options: AccountSyncOptions = {}) => {
    store.dispatch(setToken(undefined));
    store.dispatch(setState('subscriber'));
    store.dispatch(setActiveSubscriptions(structuredClone(defaultActiveSubscriptions)));
    options.onCloudSubscription?.();
    rmgRuntime.onMessage(SUBSCRIPTION_REDEEMED, () => {
        store.dispatch(setState('subscriber'));
        store.dispatch(setActiveSubscriptions(structuredClone(defaultActiveSubscriptions)));
        options.onCloudSubscription?.();
    });
};
