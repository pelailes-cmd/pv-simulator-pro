import React from 'react';
import { Alert, ScrollView, Share, StyleSheet, Text, View } from 'react-native';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import type { EstimateRevision, Project } from '@/types';
import {
  bomToCsv,
  boqToCsv,
  buildExportData,
  customerProposalText,
  toBOM,
  toBOQ,
} from '@/engine/exportEstimateEngine';
import { ESTIMATE_DISCLAIMERS } from '@/data/estimateDefaults';
import { colors, fontSize, fontWeight, spacing } from '@/theme';

interface Props {
  project: Project;
  revision: EstimateRevision;
}

/**
 * Preview screen. Renders a JSON payload, a BOM CSV, a BOQ CSV, and a
 * customer-friendly text proposal. The "Share" buttons piggy-back on RN's
 * built-in Share API so the user can route the payload to email/Drive/etc.
 *
 * Real PDF or XLSX export needs `expo-print` (already SDK-54 friendly) or
 * a dev-client `xlsx` integration. Those are left as TODO with a clearly
 * marked button.
 */
export function EstimateExportPreview({ project, revision }: Props) {
  const json = JSON.stringify(buildExportData(project, revision), null, 2);
  const bomCsv = bomToCsv(toBOM(revision));
  const boqCsv = boqToCsv(toBOQ(revision));
  const proposal = customerProposalText(revision);

  const share = async (title: string, payload: string) => {
    try {
      await Share.share({ message: payload, title });
    } catch (e) {
      Alert.alert('Could not share', String((e as Error).message ?? e));
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <Card>
        <Text style={styles.title}>Customer proposal</Text>
        <Text style={styles.body}>{proposal}</Text>
        <Button label="Share proposal" variant="primary" onPress={() => share(`${project.name} — proposal`, proposal)} fullWidth />
      </Card>

      <Card>
        <Text style={styles.title}>BOM (CSV)</Text>
        <View style={styles.preview}>
          <Text style={styles.mono} numberOfLines={20}>{bomCsv}</Text>
        </View>
        <Button label="Share BOM CSV" variant="secondary" onPress={() => share(`${project.name} — BOM.csv`, bomCsv)} fullWidth />
      </Card>

      <Card>
        <Text style={styles.title}>BOQ (CSV)</Text>
        <View style={styles.preview}>
          <Text style={styles.mono} numberOfLines={20}>{boqCsv}</Text>
        </View>
        <Button label="Share BOQ CSV" variant="secondary" onPress={() => share(`${project.name} — BOQ.csv`, boqCsv)} fullWidth />
      </Card>

      <Card>
        <Text style={styles.title}>Estimate JSON</Text>
        <View style={styles.preview}>
          <Text style={styles.mono} numberOfLines={20}>{json}</Text>
        </View>
        <Button label="Share JSON" variant="secondary" onPress={() => share(`${project.name} — estimate.json`, json)} fullWidth />
      </Card>

      <Card>
        <Text style={styles.title}>Native exports (TODO)</Text>
        <Text style={styles.body}>
          PDF and Excel/XLSX export are pre-wired in the data layer. To enable, install `expo-print`
          (Expo Go compatible — render an HTML proposal then call `printToFileAsync`) or move to a
          dev client for `xlsx`. The payload above contains everything those exporters need.
        </Text>
        <Button label="Generate PDF (coming soon)" variant="ghost" disabled onPress={() => null} fullWidth />
        <Button label="Generate Excel (coming soon)" variant="ghost" disabled onPress={() => null} fullWidth />
      </Card>

      <Card>
        <Text style={styles.title}>Disclaimers</Text>
        {ESTIMATE_DISCLAIMERS.map((d, i) => (
          <Text key={i} style={styles.disclaimer}>• {d}</Text>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.md,
  },
  title: {
    color: colors.text,
    fontWeight: fontWeight.bold,
    fontSize: fontSize.lg,
    marginBottom: spacing.sm,
  },
  body: {
    color: colors.text,
    fontSize: fontSize.md,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  preview: {
    backgroundColor: colors.bgSubtle,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
    maxHeight: 220,
    marginBottom: spacing.md,
  },
  mono: {
    color: colors.text,
    fontSize: 11,
    fontFamily: 'Courier',
  },
  disclaimer: {
    color: colors.textMuted,
    fontSize: fontSize.sm,
    marginVertical: 2,
  },
});
