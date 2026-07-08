import React from 'react';
import { Alert, FlatList, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { useProjectStore } from '@/store/projectStore';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

export default function ProjectsList() {
  const router = useRouter();
  const projects = useProjectStore((s) => s.recentProjects());
  const deleteProject = useProjectStore((s) => s.deleteProject);

  const confirmDelete = (id: string, name: string) => {
    Alert.alert('Delete project?', `"${name}" will be removed from this device.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteProject(id) },
    ]);
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={projects}
        keyExtractor={(p) => p.id}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          <Card>
            <Text style={styles.empty}>No saved simulations yet.</Text>
            <Button label="Back to home" onPress={() => router.push('/')} style={{ marginTop: spacing.md }} />
          </Card>
        }
        renderItem={({ item }) => (
          <Card onPress={() => router.push(`/workspace/${item.id}`)} style={styles.card}>
            <Text style={styles.title}>{item.name}</Text>
            <Text style={styles.meta}>
              {item.systemType} • {item.nodes.length} parts • {item.connections.length} wires
            </Text>
            <Text style={styles.date}>Updated {new Date(item.updatedAt).toLocaleString()}</Text>
            <View style={styles.actions}>
              <Button label="Open" size="sm" onPress={() => router.push(`/workspace/${item.id}`)} />
              <Button label="Estimate" size="sm" variant="primary" onPress={() => router.push(`/estimate/${item.id}`)} />
              <Button label="Present" size="sm" variant="accent" onPress={() => router.push(`/presentation/${item.id}`)} />
              <Button label="Delete" size="sm" variant="danger" onPress={() => confirmDelete(item.id, item.name)} />
            </View>
          </Card>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  list: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  card: {
    gap: 4,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  meta: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  date: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing.xs,
    marginTop: spacing.sm,
  },
  empty: {
    color: colors.textMuted,
    textAlign: 'center',
  },
});
