# PennyPlan

A browser-based budget planner for weekly and monthly income. Enter your allowance or earnings, allocate money to categories, and see your plan in a live doughnut chart.

## Features

- Separate weekly and monthly plans with navigation between periods
- Presets for rent, food, transport, savings, investments, utilities, education, and entertainment
- Custom category names, amounts, and colors
- Live allocation percentages and remaining balance
- A warning when allocations exceed income
- Local browser storage and an optional example plan
- Currency labels for MMK, USD, THB, EUR, and SGD

## Run locally

Open `index.html` in a modern browser. No installation or build step is required.

For a local development server, you can also run the following command if Python is installed.

```bash
python -m http.server 8000
```

Then open [http://localhost:8000](http://localhost:8000).

## How to use

1. Choose a currency and a weekly or monthly period.
2. Select **Edit income** and enter your income or allowance.
3. Select **Add category**, choose a preset or enter a custom name, and set an amount and color.
4. Review the chart and remaining balance. Use the edit and delete buttons to adjust categories.
5. Use the arrows to move between periods, or select **Load example** to explore a sample plan.

## Data and limitations

Plans are stored in the current browser on the current device. Clearing browser data can remove them. The app has no account system or cloud synchronization. Changing the currency changes the displayed label and does not convert amounts.

## Project files

- `index.html` — dashboard and editor
- `styles.css` — responsive layout and styling
- `app.js` — budget calculations, chart rendering, and local storage

Built with HTML, CSS, and JavaScript for a practice assignment.
