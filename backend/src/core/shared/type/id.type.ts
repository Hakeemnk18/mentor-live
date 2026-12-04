export interface IdNameView {
  id: string;
  name: string;
}

export interface slotIdView {
  id: string;
  /** day of the week ("mon" … "sun") */
  day?: string;
  time: string
}

export interface IdOnlyView {
  id: string;
}