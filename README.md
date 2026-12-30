# Finance Pulse

Finance Pulse is a personal budget dashboard in rands. You log what comes in and what goes out, and it shows where the money went each month, how close you are to your budgets and how your savings goals are coming along.

It runs entirely in the browser with plain HTML, CSS and JavaScript. There is no server, no account and no build step.

**Live demo:** [wanadebotman.github.io/Finance-Pulse-Money-Intelligence-Dashboard](https://wanadebotman.github.io/Finance-Pulse-Money-Intelligence-Dashboard/)

![Finance Pulse overview with balance, budget health, the six-month chart and the add transaction form](docs/dashboard.jpg)

## Features

- **Monthly overview.** Step between months with the arrows at the top. Four cards show the balance, a budget health score, what was spent and the savings rate for that month.
- **Charts.** Income and spending over the last six months, spending by category as a doughnut, and income against spending for the month. The charts follow the light or dark theme.
- **Transactions.** Add income or an expense with a date, amount, category and note, and tick "Repeats every month" for things like rent or a salary. Search the list, filter it by category or type, and click any transaction to edit or delete it.
- **Budgets and goals.** Set a monthly limit per category and watch its bar fill up. It turns amber past 80% and red once you go over. Savings goals track how much of a target you have put away.
- **Insights.** Short notes on the month, such as your biggest spending category and any budget that is close to its limit.
- **This month in numbers.** Total spending, top category, average per category, highest and lowest category and monthly income.
- **Export.** Download the month's transactions as a CSV file, or a one-page PDF summary.
- **Dark mode**, remembered for your next visit.
- **Works on phones.** The sidebar folds away and the transaction list turns into compact rows.

<p>
  <img src="docs/budgets.jpg" alt="Transaction list, monthly numbers and the budgets and goals panel" width="68%" />
  <img src="docs/phone.jpg" alt="Finance Pulse overview on a phone" width="28%" />
</p>

![Finance Pulse in dark mode](docs/dark.jpg)

## How it works

- **Storage.** Transactions, budgets, savings goals, repeating transactions and the theme are saved in the browser's `localStorage`. Nothing is sent anywhere, and the data stays in that one browser. On the first visit Finance Pulse loads six months of sample data so the charts have something to show.
- **Budget health.** The score starts at 100 and drops as spending gets close to income: by 40 points past 90% of income, another 35 once spending is more than income, and another 30 past 130%.
- **Savings rate.** The month's balance as a share of its income.
- **Custom controls.** `ui.js` replaces the browser's own drop-downs and date fields with styled menus and a calendar. The original `<select>` and `<input>` elements still hold the values, so the forms work as before.

## Run it locally

```bash
git clone https://github.com/WanadeBotman/Finance-Pulse-Money-Intelligence-Dashboard.git
cd Finance-Pulse-Money-Intelligence-Dashboard
python3 -m http.server 8000
```

Then open http://localhost:8000. You can also open `index.html` straight from the folder.

**Clear all data** in the sidebar empties the dashboard so you can enter your own numbers. To get the sample data back, clear the site's storage in your browser's developer tools and reload.

## Project structure

| File | What it does |
| --- | --- |
| `index.html` | Page layout, cards, forms and the edit dialog |
| `style.css` | All styling, including dark mode and the phone layout |
| `script.js` | Data, sample data, totals, charts, budgets, goals and export |
| `ui.js` | Custom drop-down menus and the date picker |
| `docs/` | Screenshots for this README |

## Built with

HTML, CSS and vanilla JavaScript, with [Chart.js](https://www.chartjs.org/) for the charts, [html2pdf.js](https://ekoopmans.github.io/html2pdf.js/) for the PDF export and the Geist and Geist Mono fonts from Google Fonts.

Built by [WanadeBotman](https://github.com/WanadeBotman).
