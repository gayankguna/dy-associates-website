/* Prices and partners. */
/* What people earn, the smallest plan that covers it, and the box it ticks in the return. */
window.KINDS = [['Salary', 1, 'jobs'], ['Bank interest', 1, 'interest'], ['Rent', 1, 'rent'], ['Freelance or professional fees', 2, 'fees'], ['Income from abroad', 2, 'foreign'], ['Dividends', 2, 'dividends'], ['Sold land or shares', 2, 'gains'], ['Gratuity or ETF', 2, 'term'], ['My own business', 3, 'business'], ['Partnership', 3, 'partner'], ['Nothing at all', 0, '']];
window.PLANS = {
  nil: { n: 'Nil', self: 4000, d: 'No income in the year', adds: ['A return showing no income', 'Your list of what you own and owe'] },
  standard: { n: 'Standard', self: 15000, d: 'Salary, savings and rent', adds: ['Salary, from one or more jobs', 'Savings and fixed deposit interest', 'Rent', 'Income from home solar panels'] },
  advanced: { n: 'Advanced', self: 25000, assisted: 35000, d: 'Several kinds of income', adds: ['Everything in Standard', 'Professional and freelance fees', 'Income from abroad', 'Dividends', 'Land, shares or assets sold', 'Gratuity, ETF, solar and donation claims', 'Other investment income'] },
  comprehensive: { n: 'Comprehensive', self: 45000, assisted: 55000, d: 'You run a business', adds: ['Everything in Advanced', 'Business income with accounts', 'Partnership and trust income', 'Losses from earlier years'] },
  /* Company fees are not set yet. Put the prices here when the partners decide. */
  company: { n: 'Company', self: null, assisted: null, d: 'A company tax return', adds: ['Business, investment and other income', 'Tax allowances on business assets', 'Losses from the last six years', 'All ten IRD schedules'] }
};
/* Partners who may sign. Add Yohan's mobile and email here when the firm supplies them. */
window.PARTNERS = [{ name: 'Dimali Manatunga', quals: 'ACA, MBA, CTA, FCMA, MAAT', ca: 'yes', phone: '0772 373 226', email: 'dyassociates7@gmail.com' }, { name: 'Yohan Perera', quals: 'FCMA, MBA, AAT', ca: 'no', phone: '', email: '' }];
window.RANK = ['nil', 'standard', 'advanced', 'comprehensive'];
window.Home = { price: p => p == null ? 'Fee on request' : 'Rs ' + p.toLocaleString('en-LK') };
