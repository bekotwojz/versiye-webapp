export type TxType = 'borc' | 'odeme'

export interface Customer {
  id: string
  no: number
  fullName: string
  phone: string
  note: string
  /** Güncel borç, kuruş cinsinden */
  balance: number
  createdAt: Date
}

export interface Transaction {
  id: string
  customerId: string
  type: TxType
  /** Kuruş cinsinden, her zaman pozitif */
  amount: number
  note: string
  date: Date
  /** Bu işlemden sonraki bakiye, kuruş */
  balanceAfter: number
  createdAt: Date
}

export const TX_LABEL: Record<TxType, string> = {
  borc: 'Borç',
  odeme: 'Ödeme',
}
