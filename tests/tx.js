let n = 0
export const tx = (type, amount, extra = {}) => ({
  id: `t${++n}`, type, amount, date: '2027-01-05', category: null, description: '', note: '',
  paymentMethod: null, checkId: null, goalId: null, billId: null, billDueDate: null,
  paydayDate: null, pairId: null, createdAt: n, updatedAt: n, ...extra,
})
