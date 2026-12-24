---
sidebar_position: 1.5
title: Provider Onboarding
description: Become a CloudRift provider and define your sites and networks in Terraform, and provision your own Ubuntu 24.04 hosts as nodes.
keywords: [CloudRift provider, provider onboarding, provider request, provision hosts, compute provider, GPU node, CPU node, datacenter setup, Terraform, cloudrift_site, cloudrift_network, rent out GPU]
---

# Provider Onboarding

Any CloudRift account can become a provider and rent out its own hosts as virtual machines.

## How It Works

It takes four steps:

1. **Provider request.** You ask once to become a provider. CloudRift reviews the request and, on approval, creates
   your provider with your account as its owner.
2. **Sites and networks.** You describe where your hosts are, and the networks they offer to rentals, in Terraform.
3. **Host provisioning.** You run the provider tools on your own computer. They connect to your hosts over SSH,
   check them, install and configure everything a VM node needs, and register each host as a node of your
   provider, at your site and with an instance type that matches its hardware. Hosts need no further review.
4. **Listing.** You list the nodes on the marketplace in Terraform when you want to rent them out.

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
the names of your instance types, a contact, and your company details.

A request is **Pending** until CloudRift reviews it, then **Approved** or **Rejected** with a reason. While it is
pending you can run the script again to change your answers; after a rejection you can send a new one. Check where
it stands with:

```shell
./rift-provider-tools/provider-request.sh --status
```

## Sites and Networks

A **site** is the place your hosts are in. A **network** is one your hosts are on, with the IP addresses rentals may
use. You define both with the [`berops/cloudrift`](https://registry.terraform.io/providers/berops/cloudrift/latest/docs)
Terraform provider, for example next to the configuration of your own network equipment.

A site is all you need if your VMs get no IP address of their own. They then reach the internet through their host and
are reachable from the host only.

Create a file such as `cloudrift.tf` with your own values:

```hcl
terraform {
  required_providers {
    cloudrift = {
      source = "berops/cloudrift"
    }
  }
}

# Reads your API key from the CLOUDRIFT_TOKEN environment variable.
provider "cloudrift" {}

resource "cloudrift_site" "ashburn" {
  name         = "us-ashburn-acme-1"
  country_code = "US" # ISO 3166-1 alpha-2
  latitude     = 39.04
  longitude    = -77.49
}

resource "cloudrift_network" "default" {
  name    = "default"
  site    = cloudrift_site.ashburn.name
  gateway = "203.0.113.1"
  netmask = 24 # prefix length

  ip_ranges = [
    {
      from             = "203.0.113.100"
      to               = "203.0.113.149"
      external_mapping = { type = "direct" }
    },
  ]
}
```

Then apply it with your personal API key. A team API key is refused.

```shell
export CLOUDRIFT_TOKEN="<your API key>"
terraform init
terraform apply
```

| Setting | What to give |
|---|---|
| `name` of the site | 3 to 41 lower-case letters, digits, `_` and `-`, starting with a letter or digit. It must be unique across CloudRift and cannot be changed later. |
| `latitude`, `longitude` | Where the site is, in decimal degrees. Site coordinates are public: round them if the exact place should stay private. |
| `name` of the network | 1 to 41 characters of the same kind, unique within the site. |
| `gateway`, `netmask` | The network's gateway and prefix length. Each host's default network interface must have an address in this network. |
| `ip_ranges` | 1 to 8 ranges for rentals. Leave out the gateway and the hosts' own addresses. |
| `external_mapping` | How the addresses are reached from outside. See [External Addresses](./networks.md#external-addresses). |

See [Network Management](./networks.md) for team networks and changes to a network.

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

Once `terraform apply` has created your site, run from the folder that holds `rift-provider-tools`:

```shell
./rift-provider-tools/provision-hosts.sh
```

It asks for each host's address (an IP, a DNS name or a `~/.ssh/config` alias), your API key, which of your
sites and networks it is on, your price and which disks to use, and saves the answers to `cloudrift-inventory.yml`. Then it checks and prepares all
hosts together, which takes 15 to 40 minutes.

:::info

Keep your computer awake and connected until the tool finishes. If it stops, run the same command again; it continues
where it stopped.

:::

To provision the host you are working on, get the tools there and give `localhost` as its address. The tool stops when
the host needs its reboot; reboot it and run the same command again.

To add hosts later, run the tool again with `--add-host`. Hosts already provisioned are left as they are.

## List Your Nodes

When a host is done, the tool prints its machine ID and a `cloudrift_node` block. Add the block to your Terraform
configuration when you want to rent the node out, and run `terraform apply`:

```hcl
resource "cloudrift_node" "gpu_01" {
  machine_id          = "3f0c1f6e-8a53-4a40-9f0e-0d6f0a7b9c11" # printed by provision-hosts.sh
  list_on_marketplace = true
}
```

- Set `list_on_marketplace` to `false` to stop offering the node to new customers.
- The block takes over a node that `provision-hosts.sh` has registered. It cannot create a node or move it to another
  site.
- Removing the block takes the node off the marketplace, but does not drain it or delete it. To take a node offline, see [Node Draining](./node-drain.md).

## The Inventory

`cloudrift-inventory.yml` is an Ansible inventory, which you can also write or edit yourself. The site and the network
are the names you gave them in Terraform:

```yaml
all:
  vars:
    cloudrift_site: us-ashburn-acme-1
    cloudrift_network: default # leave out if the site has no network
    cloudrift_price: {usd_per_hour: "0.40"} # per GPU, or per host without GPUs
    cloudrift_storage: {select: all} # formats every blank disk
  hosts:
    gpu-01:
      ansible_host: 192.0.2.11
      ansible_user: ubuntu
```

If a site or network does not exist, the tool changes nothing on your hosts and prints the Terraform to add.

An inventory from an earlier version of the tools has `cloudrift_datacenter` instead of `cloudrift_site`. The tool
stops and tells you what to change. That version created your site for you: describe the site, and its network if it
has one, in Terraform with the values they have, and import them before you run `terraform apply`:

```shell
terraform import cloudrift_site.ashburn us-ashburn-acme-1
terraform import cloudrift_network.default us-ashburn-acme-1/default
```

## Troubleshooting

| Flag | What it does |
|---|---|
| `--check-only` | Runs the checks only and changes nothing. |
| `--non-interactive` | Asks nothing; reads everything from the inventory and `CLOUDRIFT_API_KEY`. |
| `--limit` | Runs on the named hosts only. |
| `--support-bundle` | Writes an archive with the inventory, log and results, without your API key. |

`provision-hosts.sh --help` lists every flag. For help, email the support archive to
[support@cloudrift.ai](mailto:support@cloudrift.ai).
