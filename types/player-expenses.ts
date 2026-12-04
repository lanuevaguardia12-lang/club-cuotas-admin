export interface PlayerQuotaExpense {
  amount: number;
  createdAt: string;
  createdBy: string;
  date: string;
  id: string;
  updatedAt?: string;
  updatedBy?: string;
  period: string;
  playerId: string;
  playerName: string;
  rivalId?: string;
  rivalName?: string;
  concept: string;
}

export interface CreatePlayerQuotaExpenseInput {
  amount: number;
  concept: string;
  date: string;
  playerId: string;
  rivalId?: string;
}
