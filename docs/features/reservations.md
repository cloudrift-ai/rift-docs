---
sidebar_position: 2
title: Instance Reservations
description: Save on CloudRift instance costs by converting running instances to reservations. Lock in lower rates with reserved pricing.
keywords: [CloudRift reservations, reserved instances, cost savings, instance pricing, reservation conversion, cloud savings]
---

# Instance Reservations

Reservations allow you to lock in lower pricing for your CloudRift instances. Instead of paying on-demand rates, you can convert running instances into reserved ones and save on costs.

## How Reservations Work

1. **Rent an instance** as usual through the CloudRift Console or API.
2. **Convert to reserved** — Once your instance is running, you can convert it to a reservation to lock in a lower rate for a specified duration.
3. **Update duration** — You can extend or adjust the reservation duration while it's active.

Reservations are automatically unbound when an instance is deactivated or terminated.

A reservation's prepayment is charged in one step when the instance comes up; until then the amount is held and the balance shown doesn't change. Extending a reservation is charged at the reserved rate, not at the current catalog price.

## Converting a Running Instance

You can convert any running instance into a reserved one directly from the CloudRift Console. Navigate to your running instance and use the reservation conversion option to select your desired duration and see the savings.

## Managing Reservations

Reservations can be managed through the CloudRift Console, CLI, and REST API. See the [API documentation](https://api.cloudrift.ai/swagger-ui/) for the full list of reservation operations.

:::tip

For deposits larger than $2,500 (the Stripe payment limit), top up by invoice. Since v0.65.0, `POST /api/v1/account/invoices/create` sends you an invoice for $500 or more that you pay by bank transfer, and your balance is credited once the invoice is paid in full. `/invoices/list`, `/invoices/cancel` and `/invoices/pdf` list, cancel, and download your invoices. You can also contact us at [hello@cloudrift.ai](mailto:hello@cloudrift.ai) for account credit and invoicing.

:::
