/** An arrow between two cards. */
export interface ArrowProps {
  /** `right` joins two steps of a row, `down-dashed` leaves the row for the background learning group. */
  direction?: 'right' | 'down-dashed'
  className?: string | undefined
}
