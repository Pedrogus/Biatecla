import { getToken } from "../auth/gis";
import { TokenExpiradoError } from "../drive/api";

let pickerLoaded: Promise<void> | null = null;

export function loadPicker(): Promise<void> {
    pickerLoaded ??= new Promise<void>((resolve, reject) => {
        gapi.load('picker', {
            callback: () => resolve(),
            onerror: () => reject(new Error('Falha ao carregar o Picker')),
            timeout: 10_000,
            ontimeout: () => reject(new Error('O Picker demorou demmais para carregar')),
        });
    });
    return pickerLoaded;
}


export function openUpload(folderId: string): Promise<string[]> {
  const token = getToken();
  if (!token) return Promise.reject(new TokenExpiradoError());

  return new Promise<string[]>((resolve) => {
    const view = new google.picker.DocsUploadView().setParent(folderId);

    new google.picker.PickerBuilder()
      .addView(view)
      .setOAuthToken(token)
      .setDeveloperKey(import.meta.env.VITE_API_KEY)
      .setAppId(import.meta.env.VITE_APP_ID)
      .setCallback((data: google.picker.ResponseObject) => {
        if (data.action === google.picker.Action.PICKED) {
          resolve((data.docs ?? []).map((doc) => doc.id));
        } else if (data.action === google.picker.Action.CANCEL) {
          resolve([]);
        }
      })
      .build()
      .setVisible(true);
  });
}