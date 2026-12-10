---
sidebar_position: 1.5
title: Provider Onboarding
description: Become a CloudRift provider and provision your own Ubuntu 24.04 hosts as CloudRift nodes with the provider tools.
keywords: [CloudRift provider, provider onboarding, provider request, provision hosts, compute provider, GPU node, CPU node, datacenter setup, rent out GPU]
---

# Provider Onboarding

Any CloudRift account can become a provider and rent out its own hosts as virtual machines.

## How It Works

It takes two steps:

1. **Provider request.** You ask once to become a provider. CloudRift reviews the request and, on approval, creates
   your provider with your account as its owner.
2. **Host provisioning.** You run the provider tools on your own computer. They connect to your hosts over SSH,
   check them, install and configure everything a VM node needs, and register each host as a node of your
   provider, with its datacenter and an instance type that matches its hardware. Hosts need no further review.

New nodes start unlisted, so you decide when customers can rent them.

## Get the Provider Tools

On your own computer (macOS or Linux), in the folder where the tools should keep their files:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/rift-provider-tools/rift-provider-tools-latest.tar.gz | tar -xz
```

## Provider Request

```shell
./rift-provider-tools/provider-request.sh
```

It asks for your API key ([create one](https://console.cloudrift.ai/keys)), your provider name, a short tag that ends
the names of your datacenters and instance types, a contact, and your company details.

A request is **Pending** until CloudRift reviews it, then **Approved** or **Rejected** with a reason. While it is
pending you can run the script again to change your answers; after a rejection you can send a new one. Check where
it stands with:

```shell
./rift-provider-tools/provider-request.sh --status
```

## Provision Hosts

:::warning

The tool formats the blank disks you choose and hands NVIDIA GPUs over to the virtual machines. Each host reboots
once. Use hosts that do nothing else.

:::

### 1. Check the Requirements

- **Your computer:** macOS or Linux, with SSH access to each host as root or a `sudo` user.
- **Each host:** Ubuntu 24.04 on x86_64, at least 4 CPU cores and 16 GB of RAM, virtualization and the IOMMU
  enabled in the BIOS, and either a blank disk of 110 GB or more plus about 100 GB free on the system disk, or about
  210 GB free on the system disk.

The tool checks all of this before it changes anything.

### 2. Run the Tool

Once your provider request is approved, run from the same folder:

```shell
./rift-provider-tools/provision-hosts.sh
```

It asks for each host's address (an IP, a DNS name or a `~/.ssh/config` alias), your API key, the datacenter, your
price and which disks to use, and saves the answers to `cloudrift-inventory.yml`. Then it checks and prepares all
hosts together, which takes 15 to 40 minutes.

:::info

Keep your computer awake and connected until the tool finishes. If it stops, run the same command again; it continues
where it stopped.

:::

To provision the host you are working on, get the tools there and give `localhost` as its address. The tool stops when
the host needs its reboot; reboot it and run the same command again.

### 3. List Your Nodes

Switch the listing on in the [console](https://console.cloudrift.ai) when you are ready, or with:

```
POST /api/v1/nodes/set_marketplace_listing
```

To add hosts later, run the tool again with `--add-host`. Hosts already provisioned are left as they are.

## Troubleshooting

| Flag | What it does |
|---|---|
| `--check-only` | Runs the checks only and changes nothing. |
| `--non-interactive` | Asks nothing; reads everything from the inventory and `CLOUDRIFT_API_KEY`. |
| `--limit` | Runs on the named hosts only. |
| `--support-bundle` | Writes an archive with the inventory, log and results, without your API key. |

`provision-hosts.sh --help` lists every flag. For help, email the support archive to
[support@cloudrift.ai](mailto:support@cloudrift.ai).
