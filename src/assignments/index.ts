import type { ComponentType } from 'react';
import { ResponsivePseudoScatterPlot } from './week-01/ResponsivePseudoScatterPlot';
import { DatasetSummary } from './week-02/DatasetSummary';
import { SubwayReliabilityChart } from './week-03/SubwayReliabilityChart';
import { SubwayReliabilityChartImproved } from './week-04/SubwayReliabilityChartImproved';
import { SubwayReliabilityInteractive } from './week-05/SubwayReliabilityInteractive';
import { HospitalQualityExplorer } from './week-06/HospitalQualityExplorer';
import { HospitalBrushableScatterplotMatrix } from './week-07/HospitalBrushableScatterplotMatrix';
import { HospitalQualityExplorerV2 } from './week-08/HospitalQualityExplorerV2';
import { HospitalQualityInteractiveLegend } from './week-10/HospitalQualityInteractiveLegend';
import { HospitalQualityExplorerPolished } from './week-11/HospitalQualityExplorerPolished';
import { HospitalProfileExplorer } from './week-12/HospitalProfileExplorer';
import { HospitalQualityExplorerTabbed } from './week-13/HospitalQualityExplorerTabbed';
import { HospitalQualityExplorerFinal } from './final/HospitalQualityExplorerFinal';

export interface Assignment {
  id: string;
  name: string;
  component: ComponentType;
}

export const assignments: Assignment[] = [
  {
    id: '1',
    name: 'Week 1',
    component: ResponsivePseudoScatterPlot,
  },
  {
    id: '2',
    name: 'Week 2',
    component: DatasetSummary,
  },
  {
    id: '3',
    name: 'Week 3',
    component: SubwayReliabilityChart,
  },
  {
    id: '4',
    name: 'Week 4',
    component: SubwayReliabilityChartImproved,
  },
  {
    id: '5',
    name: 'Week 5',
    component: SubwayReliabilityInteractive,
  },
  {
    id: '6',
    name: 'Week 6',
    component: HospitalQualityExplorer,
  },
  {
    id: '7',
    name: 'Week 7',
    component: HospitalBrushableScatterplotMatrix,
  },
  {
    id: '8',
    name: 'Week 8',
    component: HospitalQualityExplorerV2,
  },
  {
    id: '10',
    name: 'Week 10',
    component: HospitalQualityInteractiveLegend,
  },
  {
    id: '11',
    name: 'Week 11',
    component: HospitalQualityExplorerPolished,
  },
  {
    id: '12',
    name: 'Week 12',
    component: HospitalProfileExplorer,
  },
  {
    id: '13',
    name: 'Week 13',
    component: HospitalQualityExplorerTabbed,
  },
  {
    id: 'final',
    name: 'Final Project',
    component: HospitalQualityExplorerFinal,
  },
];

export const assignmentsMap = new Map(assignments.map((ex) => [ex.id, ex]));

export const defaultAssignment = '1';
