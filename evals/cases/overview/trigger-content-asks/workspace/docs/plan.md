# Plan: team accounts

## Why

Small agencies (2 to 6 people) share one login today. 14% of new signups in
October typed an agency name in the company field.

## What changes

1. An account can have members. Roles: owner (billing, delete account) and
   member (invoices and clients only).
2. Owners invite by email. An invite link is valid for 72 hours.
3. Pricing moves from $12/month flat to $12/month plus $6 for each extra member.
4. Every invoice records which member created it. Reminder emails stay signed
   with the account name.

## Migration

Existing accounts become single-owner teams. No data moves. The `accountId` on
every record stays as it is; we add `memberId` from now on.

## Timeline

- Weeks 1-2: data model and invites
- Week 3: roles in the API
- Week 4: billing change, announced 30 days ahead to existing agencies

## Risks

- The billing change needs the 30-day notice our terms promise.
- Shared logins keep working until the owner turns them off, so an agency
  could keep paying for one seat.

## Open questions

- Do members see each other's invoices? (Maya: yes. Sam: only with a setting.)
- Do we charge for members who were invited but never logged in?
