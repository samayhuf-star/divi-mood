import { Platform, Share } from 'react-native';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { buildDayLogCsv, type ExportRowInput } from './engine/exportCsv';

/** Share a CSV of local day logs. Returns false if sharing failed. */
export async function exportDayLogsCsv(input: ExportRowInput, fileName = 'divi-mood-export.csv'): Promise<boolean> {
  const csv = buildDayLogCsv(input);
  try {
    if (Platform.OS === 'web') {
      await Share.share({ message: csv });
      return true;
    }
    const dest = new File(Paths.cache, fileName);
    if (dest.exists) dest.delete();
    dest.create();
    dest.write(csv);
    if (Platform.OS === 'ios') {
      const r = await Share.share({ url: dest.uri, message: 'Divi Mood export (stays on your devices unless you share it).' });
      return r.action !== Share.dismissedAction;
    }
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(dest.uri, { mimeType: 'text/csv', dialogTitle: 'Export Divi Mood', UTI: 'public.comma-separated-values-text' });
      return true;
    }
    await Share.share({ message: csv });
    return true;
  } catch {
    try {
      await Share.share({ message: csv });
      return true;
    } catch {
      return false;
    }
  }
}
