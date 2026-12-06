import { getToken } from "../auth/gis";
import { TokenExpiradoError } from "../drive/api";

let pickerLoaded: Promise<void> | null = null;

export function loadPicker(): Promise<void> {
  pickerLoaded ??= new Promise<void>((resolve, reject) => {
    gapi.load('picker', {
      callback: () => resolve(),
      onerror: () => reject(new Error('Falha ao carregar o Picker')),
      timeout: 10_000,
      ontimeout: () => reject(new Error('O Picker demorou demais para carregar')),
    });
  });
  return pickerLoaded;
}

export function openUpload(folderId: string): Promise<string[]> {
  const view = new google.picker.DocsUploadView().setParent(folderId);
  return showPicker(view, false);
}

export function openLink(folderId: string): Promise<string[]> {
  const view = new google.picker.DocsView(google.picker.ViewId.DOCS);
  view.setMimeTypes('application/pdf');
  view.setParent(folderId);
  view.setMode(google.picker.DocsViewMode.LIST);
  return showPicker(view, true);
}


function showPicker(
  view: google.picker.DocsUploadView | google.picker.DocsView,
  multiselect: boolean,
): Promise<string[]> {
  const token = getToken();
  if (!token) return Promise.reject(new TokenExpiradoError());

  return new Promise<string[]>((resolve) => {
    let builder = new google.picker.PickerBuilder()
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
      });

    if (multiselect) {
      builder = builder.enableFeature(google.picker.Feature.MULTISELECT_ENABLED);
    }

    builder.build().setVisible(true);
  });
}