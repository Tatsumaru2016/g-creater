export interface ProjectTemplate {
  id: string;
  width: number;
  height: number;
}

export const PROJECT_TEMPLATES: ProjectTemplate[] = [
  { id: "icon16", width: 16, height: 16 },
  { id: "sprite32", width: 32, height: 32 },
  { id: "sprite48", width: 48, height: 48 },
  { id: "sprite64", width: 64, height: 64 },
  { id: "tile16", width: 16, height: 16 },
  { id: "wide64", width: 64, height: 32 },
  { id: "tall32", width: 32, height: 64 },
];
