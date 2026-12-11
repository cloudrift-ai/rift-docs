---
sidebar_position: 4
title: Instance Management with CloudRift CLI
description: List available instance types and rent VM or Docker instances using the CloudRift CLI public API commands.
keywords: [CloudRift CLI, instance types, rent instance, rift instance, VM rental, Docker rental, instance management]
---

# Instance Management

CloudRift CLI provides commands for discovering available instance types and renting instances through the public API. These commands work with the CloudRift marketplace — unlike `rift docker run` which targets your own cluster, these commands rent instances from available providers.

## Listing Instance Types

To see what instance types are available on the marketplace:

```shell
rift instance-type list
```

This displays available instance types along with availability information.

### Filtering Results

Use `--service` to filter by instance service type:

```shell
rift instance-type list --service docker
rift instance-type list --service vm
```

Use `--datacenter` to filter by datacenter location:

```shell
rift instance-type list --datacenter us-east
```

Filters can be combined:

```shell
rift instance-type list --service vm --datacenter us-east
```

## Renting an Instance

A rental needs `--instance-type`, set to one of the names in the `Variants` column of `rift instance-type list` (for example `generic-gpu.1`), unless you rent a [custom shape on a named node](#renting-on-a-specific-node) or [on an allocation](#renting-on-an-allocation). Whether you pass `--image` or `--docker-image` decides between a VM and a Docker container. The command prints the new instance's UUID.

### Renting a VM Instance

To rent a virtual machine, pass the URL of the VM disk image with `--image`:

```shell
rift instance rent --instance-type <VARIANT> --image <VM_IMAGE_URL> --ssh-key <KEY_NAME_OR_ID>
```

`--ssh-key` adds one of your saved SSH keys to the VM, by name or by ID (`rift ssh-key list` shows both), and can be repeated. To install a key that isn't saved in your account, pass the public key file instead:

```shell
rift instance rent --instance-type <VARIANT> --image <VM_IMAGE_URL> --ssh-public-key ~/.ssh/id_ed25519.pub
```

`--ssh-public-key` can be repeated and cannot be combined with `--ssh-key`.

### Customizing a VM with cloud-init

Since v0.66.0 you can pass your own cloud-init to a VM rental:

- `--cloudinit-command <COMMAND>` runs a shell command as root at the end of the VM's first boot. The flag can be repeated; the commands run in order as one script.
- `--cloudinit-file <FILE>` applies your own cloud-init user data on top of the image's template. The file is either a `#cloud-config` document or a script that starts with `#!`, and can be at most 64 KiB. In a `#cloud-config`, lists such as `runcmd`, `users` and `write_files` are added to the template's lists; other keys replace the template's.

```shell
rift instance rent --instance-type <VARIANT> --image <VM_IMAGE_URL> \
  --cloudinit-command "apt-get update" \
  --cloudinit-command "apt-get install -y htop"
```

`--cloudinit-url` selects a cloud-init template and, since v0.64.0, only accepts the `cloudinit_url` values of the recipe catalog (`POST /api/v1/recipes/list`). Any other URL is rejected, so use the two flags above to customize a VM.

:::warning

A VM that runs your own software (an image outside the catalog, a saved environment, or your own cloud-init) and never reports ready is billed for its boot when it ends. Keep its SSH port reachable so the platform can see that it is up.

:::

### Renting a Docker Instance

To rent a Docker container, pass the image with `--docker-image`:

```shell
rift instance rent --instance-type <VARIANT> --docker-image pytorch/pytorch:latest
```

### Other Rent Options

- `--name` sets the instance name, which `rift instance inspect` and `rift instance ssh` accept in place of the UUID.
- `--datacenter` targets one or more datacenters and can be repeated.
- `--port` exposes a port and can be repeated.
- `--with-public-ip` allocates a public IP address.
- `--env KEY=VALUE` and `--docker-command` set the container's environment and command arguments; both can be repeated.
- `--team <TEAM>` rents for one of your [teams](../features/teams.md), by name or UUID. The team pays for the rental.

### Renting on a Specific Node

Since v0.64.3, `--node <NODE_ID>` rents on one named node instead of any node of the instance type. It cannot be combined with `--datacenter`. A node that is off the marketplace only accepts rentals from its operator or from the holder of an allocation on it.

```shell
rift instance rent --node <NODE_ID> --instance-type <VARIANT> --image <VM_IMAGE_URL>
```

Where your access allows it (admins, the node's provider, and allocation holders on their allocated node), you can rent a custom shape on that node instead of an instance type:

```shell
rift instance rent --node <NODE_ID> --vcpu 16 --dram 64GB --disk 500GB --gpu 1 --image <VM_IMAGE_URL>
```

`--vcpu` needs `--dram` and `--disk`. `--gpu` sets the number of whole GPUs (0 if omitted), and `--cpu-sharing` sets how vCPUs map to host cores (dedicated if omitted). Sizes take a unit, such as `48GB` or `1TiB`.

### Renting on an Allocation

If you or your team hold an allocation (dedicated capacity on one node), rent on it with `--allocation`, which takes the allocation's ID, an ID prefix, or its name:

```shell
rift instance rent --allocation <ALLOCATION> --team <TEAM> --image <VM_IMAGE_URL>
```

The rental runs on the allocation's node and is covered by the allocation. If the allocation doesn't cover it, the rental is rejected instead of billed. Without `--instance-type` or a custom shape, the rental takes everything the allocation has left. A team's allocation needs `--team`. `rift allocation list` shows the allocations you and your teams hold; see [Allocations](../datacenter_setup/allocations.md).

### Tagging Instances

Use the `--tag` flag to attach free-form labels to an instance at rent time. The flag can be repeated:

```shell
rift instance rent --instance-type <VARIANT> --image <VM_IMAGE_URL> --tag training --tag team-a
```

Tags appear on instance listings and can be used to filter instances through the [REST API](../extras/rest-api.md).

## Listing Instances

To list your instances:

```shell
rift instance list
```

By default the list covers every account you can rent from: your personal account and each team you belong to. Narrow it with a scope filter:

```shell
rift instance list --personal
rift instance list --team <TEAM>
```

`--team` takes a team's name, its UUID, or an unambiguous ID prefix, and can be repeated to include several teams. `--cluster` selects the cluster to list within each account (`default` if omitted). Add `--json` to print the API response as JSON, without credentials, for scripts and tools.

The table shows who rented each instance in the `Rented by` column and the account that pays for it, which is the team for a team rental. `Mode` reads `VM`, `Docker` or `BM` (bare metal). In JSON, `usage_info` names the renter and, for a team rental, the paying team (`team_id`, `team_name`).

Other display options: `-l` / `--show-limits` shows allocated memory and disk limits, `-c` / `--show-config` shows the instance configuration, `-g` / `--gpu-list` shows the allocated GPU PCI slots, and `-t` / `--truncate-id` shortens UUIDs.

An instance that the server stopped because the account ran out of funds reports `end_reason: "InsufficientBalance"`.

### Failure Reasons

Rentals that fail before becoming active are shown with the `Failed` status, and `rift instance list` displays the failure reason under the affected rental (for example a bad Docker image, a broken container command, or a VM boot failure). Terminating a `Failed` rental dismisses it: the status moves to `Inactive` and it disappears from the default listing. Its resources were already released when the failure was recorded.

## Inspecting an Instance

To see the hardware and connection details of one rental:

```shell
rift instance inspect <INSTANCE>
```

`<INSTANCE>` is the instance name, its UUID, or an unambiguous UUID prefix. An exact name wins over another instance's ID prefix. The output includes the instance's hardware and the SSH command to reach it. It accepts the same `--personal`, `--team`, and `--cluster` filters as `rift instance list`, and `--json` prints the API response as JSON without credentials.

## Connecting with SSH

To open an SSH session to a rental:

```shell
rift instance ssh <INSTANCE>
```

As with `inspect`, `<INSTANCE>` can be a name, a UUID, or an unambiguous UUID prefix, and the scope filters apply. Options:

- `-u` / `--user` overrides the login user. It is required for Docker containers.
- `-i` / `--identity-file` sets the SSH private key to use.
- Anything after `--` runs as a remote command instead of opening a shell:

```shell
rift instance ssh my-vm -- nvidia-smi
```

Instances that are reached through a DNS hostname instead of an IP address work the same way (since v0.66.0). A VM without a public IP has no address and accepts no inbound connections; `rift instance ssh` tells you so.

## Resetting an Instance

To hard-reboot a rented VM that no longer responds:

```shell
rift instance reset <INSTANCE>
```

This power-cycles the VM without a clean shutdown, so anything unsaved in memory is lost. The disk is kept. Prefer `sudo reboot` inside the VM while you can still reach it. Requires CLI v0.63.0 or later.

## Terminating Instances

To end one or more rentals:

```shell
rift instance terminate <INSTANCE>...
```

Terminating stops billing, and a terminated rental cannot be started again. In a terminal the command lists the instances and asks for confirmation first; `-y` / `--yes` skips the question, and scripts without a terminal are not asked. The command prints one terminated instance UUID per line and exits with code 1 if any instance was not terminated.

Add `--wait` to return only once every instance is terminated. It gives up after `--timeout` seconds (600 by default):

```shell
rift instance terminate my-vm my-other-vm --yes --wait
```

The same `--personal`, `--team`, and `--cluster` filters apply. Requires CLI v0.64.3 or later.

:::note

Since v0.62.0, the server only accepts `rift instance rent`, `rift instance list`, and `rift instance terminate` from an up-to-date CLI. If these commands fail with an `unsupported version` error, [update the CLI](../setup/cli.mdx).

:::

:::info

These commands interact with the CloudRift public API to rent instances from marketplace providers. For managing containers on your own cluster, see [Launching Jobs](./launching-jobs.md). For managing VM lifecycle (start/stop), see [VM Management](./vm-management.md). To let a coding agent use these commands, see [AI Agent Skills](./agent-skills.md).

:::
