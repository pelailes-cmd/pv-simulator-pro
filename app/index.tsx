import React from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { PROJECT_TEMPLATES } from '@/data/templates';
import { useProjectStore } from '@/store/projectStore';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

/**
 * Home / Project Dashboard. Lets the user start a new simulation from a
 * template, open recent work, or browse the equipment library.
 */
export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const recents = useProjectStore((s) => s.recentProjects());
  const createFromTemplate = useProjectStore((s) => s.createProjectFromTemplate);
  const createBlank = useProjectStore((s) => s.createBlankProject);

  const startTemplate = (key: string) => {
    const project = createFromTemplate(key);
    router.push(`/workspace/${project.id}`);
  };

  const startBlank = () => {
    const project = createBlank('New Project', 'custom');
    router.push(`/workspace/${project.id}`);
  };

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={[styles.container, { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxl }]}
    >
      <View style={styles.header}>
        <Text style={styles.eyebrow}>PV SIMULATOR PRO</Text>
        <Text style={styles.title}>Design and present solar systems in minutes.</Text>
        <Text style={styles.subtitle}>
          Drag equipment onto a clean single-line diagram. Validate it. Run the simulator. Show the customer.
        </Text>
      </View>

      <View style={styles.actions}>
        <Button label="Create new simulation" variant="primary" size="lg" onPress={startBlank} fullWidth />
        <View style={styles.actionRow}>
          <Button label="Open project" variant="secondary" size="md" onPress={() => router.push('/projects')} />
          <Button label="Equipment library" variant="ghost" size="md" onPress={() => router.push('/library')} />
        </View>
      </View>

      {recents.length > 0 ? (
        <View style={styles.actions}>
          <Button
            label="Open estimate / BOQ / BOM for last project"
            variant="accent"
            size="md"
            onPress={() => router.push(`/estimate/${recents[0]!.id}`)}
            fullWidth
          />
        </View>
      ) : null}

      <Text style={styles.sectionTitle}>Templates</Text>
      <View style={styles.templates}>
        {PROJECT_TEMPLATES.map((tpl) => (
          <Card key={tpl.key} onPress={() => startTemplate(tpl.key)} style={styles.templateCard}>
            <View style={styles.templateBadge} />
            <Text style={styles.templateTitle}>{tpl.title}</Text>
            <Text style={styles.templateSubtitle}>{tpl.subtitle}</Text>
          </Card>
        ))}
      </View>

      <Text style={styles.sectionTitle}>Recent projects</Text>
      {recents.length === 0 ? (
        <Card>
          <Text style={styles.empty}>No projects yet. Start one from a template above.</Text>
        </Card>
      ) : (
        <View style={styles.recents}>
          {recents.slice(0, 6).map((p) => (
            <Card key={p.id} onPress={() => router.push(`/workspace/${p.id}`)}>
              <Text style={styles.recentTitle}>{p.name}</Text>
              <Text style={styles.recentMeta}>
                {systemTypeLabel(p.systemType)} • {p.nodes.length} parts • {p.connections.length} wires
              </Text>
              <Text style={styles.recentDate}>{new Date(p.updatedAt).toLocaleString()}</Text>
            </Card>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

function systemTypeLabel(t: string): string {
  switch (t) {
    case 'grid_tie':
      return 'Grid-Tie';
    case 'hybrid':
      return 'Hybrid';
    case 'off_grid':
      return 'Off-Grid';
    case 'pv_ups':
      return 'PV + UPS';
    case 'pv_battery':
      return 'PV + Battery';
    case 'custom':
      return 'Custom';
    default:
      return t;
  }
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: {
    marginBottom: spacing.md,
  },
  eyebrow: {
    color: colors.accent,
    fontSize: fontSize.xs,
    fontWeight: fontWeight.semibold,
    letterSpacing: 2,
    textTransform: 'uppercase',
    marginBottom: spacing.sm,
  },
  title: {
    color: colors.text,
    fontSize: fontSize.xxl,
    fontWeight: fontWeight.bold,
    lineHeight: 32,
  },
  subtitle: {
    color: colors.textMuted,
    fontSize: fontSize.md,
    marginTop: spacing.sm,
    lineHeight: 22,
  },
  actions: {
    gap: spacing.sm,
  },
  actionRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  sectionTitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    fontWeight: fontWeight.semibold,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginTop: spacing.md,
  },
  templates: {
    gap: spacing.sm,
  },
  templateCard: {
    flexDirection: 'column',
    gap: 4,
  },
  templateBadge: {
    height: 4,
    width: 36,
    backgroundColor: colors.accent,
    borderRadius: 2,
    marginBottom: spacing.xs,
  },
  templateTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  templateSubtitle: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
  },
  recents: {
    gap: spacing.sm,
  },
  recentTitle: {
    color: colors.text,
    fontSize: fontSize.lg,
    fontWeight: fontWeight.semibold,
  },
  recentMeta: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginTop: 2,
  },
  recentDate: {
    color: colors.textFaint,
    fontSize: fontSize.xs,
    marginTop: spacing.xs,
  },
  empty: {
    color: colors.textMuted,
  },
});
