---
sidebar_position: 8.5
title: Allocations
description: Assign dedicated capacity on a CloudRift node to a team or user with allocations. Create, update, and revoke allocations with the rift CLI.
keywords: [CloudRift allocations, dedicated capacity, resource quotas, rift allocation, provider management, reserved node capacity]
---

# Allocations

An allocation sets aside capacity on one node for one customer. Providers and admins use allocations to give a team or a user dedicated vCPUs, GPUs, memory, and disk on a node, outside the public marketplace.

## How Allocations Work

- An allocation belongs to a team or a user and covers a budget of vCPUs, GPUs, memory, and disk on a single node.
- Rentals covered by an allocation are checked against what is left of its budget and are not billed.
- A node with an active allocation leaves the public marketplace pool. Accounts that don't hold an allocation on it cannot rent it directly.
- An account that holds an active allocation rents only on its allocated nodes, not on the public marketplace.

Only admins and the node's provider can create, update, and revoke allocations. The commands below need CLI v0.66.0 or later; the same operations are available in the REST API as `POST /api/v1/quotas/create`, `/list`, `/update` and `/revoke`.

## Creating an Allocation

```shell
rift allocation create --node <NODE> --team <TEAM> --name <LABEL> --vcpu 32 --dram 128GB --disk 1TB --gpu 2
```

`--node` takes the node's ID or hostname. `--team` takes a team's name or UUID; use `--user <USER_UUID>` to assign the allocation to a single user instead. If you leave out the budget (`--vcpu`, `--dram`, `--disk`, `--gpu`), the allocation takes everything on the node that no other allocation holds.

## Listing Allocations

To list the active allocations on the nodes you operate, whoever holds them:

```shell
rift allocation list --operated
```

Without `--operated`, the command lists the allocations that you and your teams hold: the budget, how much of it running rentals use, the node, the validity, and whether the allocation is active. Narrow it with `--personal` or `--team <TEAM>`, and add `--json` for scripts.

## Updating an Allocation

```shell
rift allocation update <ALLOCATION> --gpu 4 --valid-till 2027-03-31
```

`<ALLOCATION>` is the allocation's ID or name. The command changes only the fields you name: `--name`, `--vcpu`, `--gpu`, `--dram`, `--disk`, and the validity, which is either `--valid-till <DATE>` or `--no-expiry`.

## Revoking an Allocation

```shell
rift allocation revoke <ALLOCATION>
```

Revoking stops new rentals on the allocation. Rentals that are already running continue. In a terminal the command asks for confirmation; `--yes` skips the question.

## Renting on an Allocation

The customer rents on their allocation with `rift instance rent --allocation`. See [Renting on an Allocation](../cli-interface/instance-management.md#renting-on-an-allocation).
