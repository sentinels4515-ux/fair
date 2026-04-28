export interface FairnessMetrics {
  score: number;
  disparateImpact: number;
  equalizedOdds: number;
  demographicParity: number;
}

export interface FeatureBias {
  feature: string;
  importance: number;
  biasContribution: number;
}

export interface FixRecommendation {
  id: string;
  title: string;
  description: string;
  type: 'reweighing' | 'threshold' | 'removal';
  estimatedImpact: {
    fairnessDelta: number;
    accuracyDelta: number;
  };
}

export interface TimelineDataPoint {
  version: string;
  date: string;
  fairnessScore: number;
  accuracy: number;
}

export interface AuditReport {
  overallScore: number;
  riskLevel: 'Low' | 'Medium' | 'High';
  riskDescription: string;
  metrics: FairnessMetrics;
  featureBiases: FeatureBias[];
  recommendations: FixRecommendation[];
  timeline: TimelineDataPoint[];
}
