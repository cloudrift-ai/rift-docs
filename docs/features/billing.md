---
sidebar_position: 2.5
title: Billing and Balance
description: How CloudRift billing works. Top up your balance by card or invoice, see when instances start and stop being billed, and understand holds, failed boots, and what happens when the balance runs out.
keywords: [CloudRift billing, account balance, top up, invoice, per-second billing, holds, insufficient balance, auto top-up, 3D Secure, refunds]
---

# Billing and Balance

CloudRift is prepaid. You add funds to your account balance, and your instances and volumes draw from it while they run. This page explains how the balance is funded, when usage is billed, and what happens when the balance runs low.

## Adding Funds

### By Card

Top up by card in the [CloudRift Console](https://console.cloudrift.ai). Card payments go through Stripe, which limits a single payment to $2,500.

Depending on the email domain of your account, the first card payment, or the first time you save a card, requires 3D Secure verification with your bank.

### Auto Top-Up

With auto top-up enabled, your saved card is charged when the balance drops below your threshold. Auto top-up can't make an account's first card payment while that payment needs 3D Secure, so complete one manual payment first.

### By Invoice

Since v0.65.0 you can top up by invoice and pay by bank transfer, which suits amounts above the card limit:

```
POST /api/v1/account/invoices/create
```

An invoice is for $500 or more. Your balance is credited once the invoice is paid in full. `/api/v1/account/invoices/list`, `/cancel` and `/pdf` list, cancel, and download your invoices.

## What Is Billed

| Item | How it is billed |
|---|---|
| On-demand instances | Priced per hour and billed per second while the instance runs. |
| [Reservations](./reservations.md) | Prepaid for the reserved duration at a lower rate. |
| [Persistent volumes](./volumes.md) | Billed on their own for as long as they exist, whether or not an instance is attached. |
| Public IP addresses | Billed along with the instance that uses them. |

There are no charges for data going in or out.

Rentals for a [team](./teams.md) are paid from the team's balance, not from the balance of the member who started them.

## When Billing Starts and Stops

- **Start**: a VM is billed from the moment it reports ready, not from the moment you request it.
- **Stop**: billing ends when you stop or terminate the instance, not when the cleanup on the node finishes.
- **Paused VMs** keep their resources and are still billed.
- **Unreachable nodes**: a rental is not billed while its node isn't reporting to CloudRift, starting 15 seconds after the node's last report. This covers compute, the public IP, and attached volumes. Billing resumes when the node is back, and the outage is not charged.

## Holds

Some funds are set aside before they are charged:

- **Instance boot**: starting an on-demand instance holds 16 minutes of its hourly price. When the instance starts billing, the hold shrinks to what the boot cost and is used up by the bill.
- **Reservation prepayment**: the prepayment is held from the request until the reserved instance comes up, then charged in one step.

A hold doesn't change the balance shown and isn't a transaction, but held funds can't be spent on anything else. They also count as spent for the low-balance alert and the auto top-up threshold. Through the API, account info lists your `holds`, and `transactions/list` with `with_holds` shows them next to your transactions.

If your account can't cover the hold for a new instance, the rent is refused with a `400` "Insufficient balance" error.

## Boots That Never Finish

Whether a boot that doesn't complete is billed depends on why:

| What happened | Billed? |
|---|---|
| The platform failed the boot: the node stopped reporting, the host stopped the VM, or a catalog image never became ready. | No. The hold is returned. |
| You terminated the instance while it was booting, or the account ran out of funds. | Yes, for the time the boot took. |
| The VM runs your own software (a custom image, a saved environment, or your own cloud-init) and never reports ready. | Yes, for its boot, when the instance ends (since v0.67.0). |

For the last case, keep the VM's SSH port reachable so the platform can see that it is up.

## When the Balance Runs Out

- You get a low-balance alert by email when the balance drops below the alert threshold. For a team, the alert goes to the team's owners.
- When the balance is used up, running on-demand instances are stopped. Such an instance reports `end_reason: "InsufficientBalance"`.
- **Persistent volumes are deleted** when the balance is depleted. Keep a positive balance to avoid losing data.

## Transactions and Refunds

Every charge and payment appears in your transaction list in the console and through the API. Invoice payments are listed as `InvoicePayment` and `InvoicePaymentReversal`. A card refund is listed as a transaction too and is taken off the balance.

## Related Pages

- [Instance Reservations](./reservations.md)
- [Persistent Volumes](./volumes.md)
- [Billing troubleshooting](../troubleshooting/setup-and-general.md#billing--account)
