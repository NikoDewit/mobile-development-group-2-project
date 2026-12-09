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
