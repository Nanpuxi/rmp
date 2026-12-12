// rmgRuntime.getInstance() === 'Tauri' requires an async rmgRuntime.ready().
export const isTauri = '__TAURI__' in window.parent;

// Deprecated compatibility exports. No application code should use these endpoints.
export const subscription_endpoint = '';
export const random_station_names_endpoint = '';
export const station_name_translation_endpoint = '';
export const shared_work_endpoint = '';
export const image_endpoint = '';
