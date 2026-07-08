import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { EquipmentPalette } from '@/components/library/EquipmentPalette';
import { colors } from '@/theme';

/**
 * Standalone equipment catalog view. From here the user can browse all
 * library items; tapping one previews its detail (placeholder Alert for
 * now — the same EquipmentEditor sheet is used inside the workspace).
 */
export default function LibraryScreen() {
  return (
    <View style={styles.container}>
      <EquipmentPalette
        onSelect={(def) =>
          Alert.alert(def.name, `${def.description}\n\nOpen a project to drop this onto the workspace.`)
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
});
