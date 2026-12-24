---
sidebar_position: 7
title: Network Management
description: Manage the networks of your CloudRift sites in Terraform. Create, update, and delete networks with team-based access control.
keywords: [CloudRift networks, network management, Terraform, cloudrift_network, site networking, team access, network configuration, provider management]
---

# Network Management

A network holds the IP addresses that VMs at one of your sites can get. You define sites and networks in Terraform, with the [`berops/cloudrift`](https://registry.terraform.io/providers/berops/cloudrift/latest/docs) provider. A network can be open to every rental or reserved for one team.

## Key Concepts

- **Team-scoped networks** — Restrict a network to members of a specific team by assigning a team ID. Set `team_id` to null to make a network public.
- **Per-site configuration** — A network belongs to one site, the place your hosts are in. Providers and admins see full network details; regular users see only network names.
- **IP management** — Each network includes IP ranges, netmask, and interface configuration, plus a gateway. The [provider tools](./self-onboarding.md) need a network with a gateway, a netmask and at least one IP range.

## Managing Networks

### Creating a Network

Add a `cloudrift_network` to the Terraform configuration that holds your site, then run `terraform apply`. [Provider Onboarding](./self-onboarding.md#sites-and-networks) has a complete example with the site, the provider settings and what each value means.

```hcl
resource "cloudrift_network" "private" {
  name    = "acme-private"
  site    = cloudrift_site.ashburn.name
  gateway = "10.20.0.1"
  netmask = 24
  team_id = "00000000-0000-0000-0000-000000000000" # leave out to open the network to every rental

  ip_ranges = [
    {
      from             = "10.20.0.100"
      to               = "10.20.0.149"
      external_mapping = "Direct"
    },
  ]
}
```

### Updating Network Access

Change the network in Terraform and run `terraform apply`:

- Set `team_id` to reserve the network for the members of a team.
- Remove `team_id` to open the network to every rental.

Read the plan before you confirm it: Terraform may have to replace a network to change other settings.

### External Addresses

Each IP range of a network states how its addresses are reached from outside your network. Since v0.66.0 this is a required `ExternalAddressMapping` on every `NetworkIpRange`, with one of three values:

| Mapping | Meaning |
|---|---|
| `Direct` | Instances are reachable at their internal IP address; there is no NAT. |
| `NatIpRange` | 1:1 static NAT from the range onto an external range, given as `from` and `to`. |
| `NatSingle` | Many-to-one NAT behind a single external IPv4 address or DNS hostname. |

Use `NatSingle` with a DNS hostname if your public IP is not stable but a DNS record that follows it is. Customers then connect to their VMs through the hostname, and `rift instance ssh`, `list` and `inspect` show it in place of an IP address.

:::warning

This replaces the optional `external_from` and `external_to` fields on `/api/v1/network/add` and `/api/v1/network/list`. Scripts that send or read those fields need to be updated.

:::

### Outbound Proxy

If VMs at your site must reach the internet through a proxy, you can set an optional outbound HTTP(S) proxy on a network, along with bypass targets for Docker and curl. New VMs that get an IP from that network are configured through cloud-init to use the proxy for APT, the Docker daemon, the Docker client, and curl. The proxy URL cannot contain credentials.

### Deleting a Network

Remove the network from your Terraform configuration and run `terraform apply`. Only the provider that owns the site, and CloudRift admins, can manage its networks.

## Visibility

- **Providers and admins** see full network details: gateway, netmask, interface, server address, team ID, IP ranges, and executor info.
- **Regular users** see network names only.

The [API documentation](https://api.cloudrift.ai/swagger-ui/) lists the network endpoints Terraform uses.
