# Scope Changes

What we changed from our Phase 2 plan (the Figma screens and user flows) and why.
Everyone adds their own changes here.

## Whole team

- **Took out notifications** (1.11). They weren't part of the main demo flow, so we cut them to spend more time on the core features.
- **Took out the "reminder" settlement state.** It needed notifications to work. Settlements still have pending, confirmed and cancelled.

## Auth, groups and profile

- **No forgot/reset password** (1.1, 1.2). We don't have a way to send reset emails, and we didn't want a link that does nothing.
- **"Join a group" on login goes to create account** (1.1). You need an account before you can join, so new people sign up first and then join from the Groups tab.
- **Create group only asks for a name** (1.7). Our groups table doesn't have spots for type or dates, and budgets are per person, not per group.
- **Group cards show the member count** (1.6) instead of dates and total spent. We don't store dates, and the spent total comes from the expenses and balances features.
- **No dates on group details** (1.10), same reason.
- **No invite by email** (1.8). There's no invites table or email sending, so people join with the invite code, which has a copy button.
- **No preview before joining** (1.9). You can only see a group once you're in it, so you type the code and join straight away. The button says "Join group" since we don't know the name until you're in.
- **No "already in this group" message** (1.9). Joining twice is safe, so it just opens the group.
- **Editing your name happens right in the profile card** (1.11) instead of on its own screen. It's simpler, and you can only change your name anyway, since the database doesn't let you change your sign-in email.
- **No "are you sure?" when leaving create group** (1.7). The form only has one box, so it wasn't worth it for the MVP.

<<<<<<< HEAD
## Balances, Home Dashboard and Settlements

- **Incoming payments are displayed on the Balances screen.** Added a section showing pending payments addressed to the logged-in user, including the payer, group and amount. This gives recipients a direct way to open and review pending settlements.
- **Balances are calculated from database records.** Instead of displaying static balance values, the application calculates outstanding debts using group expenses, expense splits and settlement records.
- **Balances refresh when users return to the screen.** The Balances screen reloads its information when it regains focus and also supports pull-to-refresh, keeping displayed balances and incoming payments current.
- **Settlement status is managed through the database.** Settlement requests are stored as pending until confirmed or cancelled. Confirmation and cancellation update the settlement status rather than processing payments inside the application.
=======
## Expenses

- **Date is changed with previous and next day arrows** (2.1) instead of a date picker. The arrows work the same on Android and iOS and don't need an extra library.
- **The Group row can't be tapped** (2.1). An expense is added from a group, so the group is already chosen and stays fixed.
- **No group balance on "Expense added"** (2.5). The balance depends on the balances feature, so we show the amount, who paid, your share and the budget warning only.
- **Delete is a filled red button** (2.7) instead of a text link. It matches the shared danger button and is easier to see.
- **No "last edited" time on the expense detail** (2.7). "Added by" is shown, but the database doesn't store when an expense was changed.
- **Editing an expense isn't one all-or-nothing save.** An update changes the expense and then its shares in separate requests, so a network failure in the middle could leave old shares behind. Making it a single step would need a database function, so we left it for after the MVP.
- **Added a spending chart** (2.6) that isn't in the Figma. The expense history starts with a bar chart of spending by category, drawn with plain React Native views, so there's no chart library to install.

## Budgets

- **Budgets can also never reset** (4.3). Along with weekly and monthly, a budget can be set to "Never", which counts every expense in the group instead of starting over each week or month. This needed one database change: the budgets table now also allows `never` as a period.
- **Removing a budget uses the phone's own confirmation alert** (4.4) instead of a custom dialog. It does the same job (Cancel or Remove), already matches the phone's light or dark setting, and is less code to maintain.
>>>>>>> origin/main
