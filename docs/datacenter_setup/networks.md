---
sidebar_position: 7
title: Network Management
description: Manage networks in your CloudRift datacenter. Create, update, and delete networks with team-based access control.
keywords: [CloudRift networks, network management, datacenter networking, team access, network configuration, provider management]
---

# Network Management

CloudRift allows providers and admins to manage networks within their datacenters. Networks can be scoped to specific teams or made public, giving you fine-grained control over access to your infrastructure.

## Key Concepts

- **Team-scoped networks** — Restrict a network to members of a specific team by assigning a team ID. Set `team_id` to null to make a network public.
- **Per-datacenter configuration** — Networks are managed at the datacenter level. Providers and admins see full network details; regular users see only network names.
- **IP management** — Each network includes IP ranges, netmask, and interface configuration, plus an optional gateway. Networks can be created without specifying a gateway IP.

## Managing Networks

### Creating a Network

Create networks through the CloudRift Console or REST API. When creating a network, you can specify a team by ID or by name to restrict access.

### Updating Network Access

Update team access on existing networks. You can:

- Assign a network to a team (by ID or name) to restrict access to team members.
- Set the team to null to make a network public.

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

If VMs in your datacenter must reach the internet through a proxy, you can set an optional outbound HTTP(S) proxy on a network, along with bypass targets for Docker and curl. New VMs that get an IP from that network are configured through cloud-init to use the proxy for APT, the Docker daemon, the Docker client, and curl. The proxy URL cannot contain credentials.

### Deleting a Network

Remove networks that are no longer needed. Only providers, admins, and the datacenter owner can manage networks.

## Visibility

- **Providers and admins** see full network details: gateway, netmask, interface, server address, team ID, IP ranges, and executor info.
- **Regular users** see network names only.

Network management is available through the CloudRift Console and REST API. See the [API documentation](https://api.cloudrift.ai/swagger-ui/) for the full list of network endpoints.
