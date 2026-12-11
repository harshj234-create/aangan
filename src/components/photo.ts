import * as ImagePicker from 'expo-image-picker';
import { Platform } from 'react-native';

/** Take a photo with the camera (or choose one), square-cropped and compressed for slow internet. */
export async function pickPhoto(camera: boolean): Promise<string | undefined> {
  const opts: ImagePicker.ImagePickerOptions = { mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.5 };
  try {
    if (camera && Platform.OS !== 'web') {
      const perm = await ImagePicker.requestCameraPermissionsAsync();
      if (!perm.granted) return undefined;
      const r = await ImagePicker.launchCameraAsync({ ...opts, cameraType: ImagePicker.CameraType.front });
      return r.canceled ? undefined : r.assets[0]?.uri;
    }
    const r = await ImagePicker.launchImageLibraryAsync(opts);
    return r.canceled ? undefined : r.assets[0]?.uri;
  } catch {
    return undefined;
  }
}
