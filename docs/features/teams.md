---
sidebar_position: 7
title: Teams
description: Share a CloudRift account balance, rentals, and SSH keys with your colleagues. Create teams, manage members and roles, and answer invites from the console or the rift CLI.
keywords: [CloudRift teams, team account, team members, team invites, team roles, rift team, shared billing]
---

# Teams

A team is a shared CloudRift account. Its members rent instances that the team pays for, so a group works from one balance instead of each person topping up their own.

You can manage teams in the [CloudRift Console](https://console.cloudrift.ai), through the [REST API](../extras/rest-api.md), and, since v0.66.0, with the `rift team` commands described here.

## Roles

Each member has one of three roles:

- **Owner**: manages members and team API keys, and is the only role that can make someone else an owner. A team always keeps at least one owner.
- **Admin**: manages members and team API keys. An admin cannot make anyone an owner, and cannot change or remove an owner.
- **Member**: rents and uses instances on the team's account.

## Listing Your Teams

```shell
rift team list
rift team show <TEAM>
```

`rift team list` shows your teams and your role in each. `rift team show` adds the team's members and its pending invites. `<TEAM>` is a team's name, its UUID, or an unambiguous ID prefix. Both commands take `--json`.

## Creating a Team

```shell
rift team create <NAME> --description "ML research group"
```

`--description` is optional. Team names are unique: creating a team with a name that is already taken fails. You can create up to 10 teams a day.

## Managing Members

Owners and admins add, change, and remove members:

```shell
rift team member add <TEAM> <EMAIL> --role member
rift team member update <TEAM> <EMAIL_OR_USER_ID> --role admin
rift team member remove <TEAM> <EMAIL_OR_USER_ID>
```

`--role` is `owner`, `admin`, or `member`.

What `add` does depends on who the email belongs to:

- Someone you already share a team or an organization with becomes a member right away.
- Every other email gets an invite, whether or not it has a CloudRift account. The response doesn't reveal which of the two it is.

To cancel a pending invite, run `rift team member remove` with the invited email.

## Answering Invites

To see the invites sent to you and answer them:

```shell
rift team invite list
rift team invite accept <TEAM>
rift team invite decline <TEAM>
```

Accepting adds you to the team with the role you were invited with. Someone without a CloudRift account joins the team when they sign up with the invited email address.

## Renting for a Team

Pass `--team` to rent an instance that the team pays for:

```shell
rift instance rent --team <TEAM> --instance-type <VARIANT> --image <VM_IMAGE_URL>
```

`rift instance list --team <TEAM>` lists only that team's rentals. See [Instance Management](../cli-interface/instance-management.md).

## Team API Keys

A team API key authenticates as the team rather than as a person. Team keys are visible to the team's members and managed by its owners and admins.

A team key works only while the user who created it is still a member of the team. It can reach the team's transactions, invoices, and payment settings only while that user is an owner or admin.
