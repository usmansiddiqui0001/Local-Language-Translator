
export enum AppStatus {
  IDLE,
  LISTENING,
  PROCESSING,
  SUCCESS,
  ERROR,
}

export interface Language {
  code: string;
  name: string;
}
