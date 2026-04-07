export interface ParsedCredentialFile {
  clientId: string;
  clientSecret: string;
  redirectUris: string[];
}

export interface CalendarSummary {
  id: string;
  calendar: string;
  readOnly: boolean;
  accessRole?: string;
  primary?: boolean;
}

export interface EventSummary {
  id: string;
  calendarId: string;
  calendar?: string;
  title: string;
  start: string;
  end: string;
  allDay: boolean;
  readOnly: boolean;
  location?: string;
  notes?: string;
  url?: string;
}
