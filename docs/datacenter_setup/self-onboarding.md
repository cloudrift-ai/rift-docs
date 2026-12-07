---
sidebar_position: 1.5
title: Onboard Your Own Machine
description: Become a CloudRift provider, then set up your own Ubuntu 24.04 machines as CloudRift nodes from your own computer over SSH. For compute providers.
keywords: [CloudRift provider, self-onboarding, onboard machine, compute provider, GPU node, CPU node, datacenter setup, rent out GPU]
---

# Onboard Your Own Machine

The self-onboarding tool turns fresh Ubuntu 24.04 machines into CloudRift nodes that rent virtual machines to
CloudRift customers. Onboarding takes two steps:

1. **Become a provider.** You send a request to become a provider once. CloudRift reviews it.
2. **Onboard your machines.** After the approval you run the tool on your own computer. It reaches your machines over
   SSH, checks them, prepares them and adds them to your provider at once, with no further review. You can also run
   it on a machine itself.

Until your provider request is approved, the tool cannot onboard any machine.

:::warning

The tool formats the blank disks you choose, so everything on them is lost. Without blank disks it uses free space on
the system disk instead and formats nothing. On a machine with NVIDIA GPUs it hands
the GPUs over to the virtual machines: the machine itself can no longer use them, and a screen connected to them
goes dark. Each machine reboots once during the setup. Use machines that do nothing else.

:::

## What You Need

On your own computer (macOS or Linux), from which you run the tool:

- `ssh` access to each machine as root or as a user with `sudo`, with an SSH key. Without passwordless `sudo`, the
  tool asks for the password with `--ask-become-pass`.
- Optionally, one gateway (jump host) through which you reach the machines. Its host key must already be in your
  `~/.ssh/known_hosts`: connect to it once with `ssh` before you start.
- Python 3.12, 3.13 or 3.14. Without one, the tool offers to download one for that run only (about 200 MB, into a
  temporary folder that it deletes afterwards). Answer no to install Python yourself, for example with
  `brew install python@3.14` on macOS.
- An internet connection.
- A CloudRift account and an API key. Create the key at [console.cloudrift.ai/keys](https://console.cloudrift.ai/keys).
- For step 2, an approved provider request (step 1).

On each machine:

- Ubuntu 24.04 on x86_64 with `python3`, and an internet connection.
- At least 4 CPU cores and 16 GB of RAM.
- Room for the disks of the virtual machines, in one of these ways:
  - a blank disk (no partitions, not mounted) of about 110 GB or more, and about 100 GB free on the system disk;
  - no blank disk, and about 210 GB free on the system disk.
- Virtualization (VT-x or AMD-V) and the IOMMU (VT-d or AMD-Vi) switched on in the BIOS.

The tool checks all of this first and prints every check as PASS, WARN or FAIL. If a check fails on a machine, it
changes nothing on that machine.

:::tip

If Hyper-Threading (SMT) is off in the BIOS, the check shows a WARN: the machine still onboards, but it is sold with
half the vCPUs it could have. Turn Hyper-Threading on before you onboard the machine.

:::

## Step 1: Become a Provider

Download and unpack the bundle as in [Download the Bundle](#download-the-bundle), then run its provider request
script. You can run it on any computer with python3 and your API key; it needs no root and changes nothing:

```shell
./cloudrift-self-onboard/self-onboard/request-provider.sh
```

It asks for:

- your provider name (3 to 64 characters), as customers will see it;
- a short tag (2 to 12 lower-case letters or digits). It ends the names of your datacenters and instance types, for
  example `us-councilbluffs-acme-1`;
- a contact name and email address;
- your company's legal name, country and, optionally, website;
- optionally, the capacity you plan to offer, for example `4 machines with 8x RTX 4090 in Q1`.

CloudRift reviews the request and approves it or rejects it with a reason. Run
`./cloudrift-self-onboard/self-onboard/request-provider.sh --status` to see where it stands. While it is pending you can
run the script again to change your answers. After a rejection you can send a new request. The approval creates your provider, with
your account as its owner.

## Step 2: Onboard Your Machines

Once your provider is approved, open a terminal on your own computer, go to the folder where the tool should keep its
files, and run:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | bash
```

Do not run it with `sudo`. The script downloads the tool, checks its sha256, unpacks it to
`~/.local/share/cloudrift-self-onboard/bundle` and starts `onboard.sh` in the current folder. Options go after
`bash -s --`, for example:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | bash -s -- --check-only
```

The first run also sets up the tool's own copy of Ansible in `~/.local/share/cloudrift-self-onboard`. It does not
use or change any other Ansible on your computer.

:::info

To onboard the machine you are working on, run the same command on that machine and give `localhost` as the
machine's address. The tool then works without SSH, as root or with `sudo`. It cannot reboot the machine it runs on:
when the reboot is due it stops and says so. Reboot the machine and run the same command again; it continues from
there.

:::

### Download the Bundle

If you prefer to look at what you run first, download the bundle, check its sha256 and start the tool yourself:

```shell
curl -fLO https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/cloudrift-self-onboard-latest.tar.gz
curl -fLO https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/cloudrift-self-onboard-latest.tar.gz.sha256
sha256sum -c cloudrift-self-onboard-latest.tar.gz.sha256
tar -xzf cloudrift-self-onboard-latest.tar.gz
./cloudrift-self-onboard/self-onboard/onboard.sh
```

On macOS, use `shasum -a 256 -c` instead of `sha256sum -c`.

These URLs go live when the first version of the tool is published.

The bundle contains a `README.md` with the same steps and a `SKILL.md` you can give to your own coding agent.

## What Happens

The first time, the tool asks for each machine:

- a name for it, such as `node-1`;
- its address: an IP address, a DNS name, or a `Host` alias from your `~/.ssh/config`. The tool looks an alias up
  and writes the real address, user, port and gateway. It never changes `~/.ssh/config`;
- the SSH user and port;
- the gateway (jump host), if you reach the machine through one, with its user and port.

It writes the answers to `cloudrift-inventory.yml` in the current folder. CloudRift later reaches your machines with
the same address, user, port and gateway, so give the ones that work from outside your network.

Then it asks for your API key (hidden while you type) and checks every machine. After the checks it asks about what it
cannot measure:

- the datacenter: the name of one you already have, or a new one with its city, country and coordinates;
- whether virtual machines get public IP addresses. Answer no unless CloudRift asked you otherwise;
- your price in USD per hour: per GPU on a GPU machine, per machine otherwise;
- where the disks of the virtual machines go: which blank disks to format (`all` is usually right, and falls back to
  the system disk when there is no blank disk), or `file` for the system disk. Formatting needs a typed `yes`;
- on a GPU machine, a typed `yes` to hand the GPUs over to the virtual machines.

The machines of one run share these answers. Before it changes anything, the tool asks you to confirm that your
computer stays on.

:::warning

Keep your computer powered on, awake and connected for the whole setup: about 15 to 40 minutes. If it sleeps, loses
the network or the terminal closes, the machines are left half prepared. Then run the same command again; it
continues where it stopped. On macOS, `caffeinate -is` in front of the command keeps the computer awake.

:::

Then it prepares all machines together. Each machine reboots once; the tool waits for it to come back and goes on.
At the end it prints a summary with one line per machine and what to do next. The log and the results stay in the
`onboarding` folder next to the inventory.

### The Inventory

`cloudrift-inventory.yml` is a plain Ansible inventory. You can edit it, or write it yourself:

```yaml
all:
  vars:
    cloudrift_datacenter: {name: us-ashburn-acme-1, city: Ashburn, country: USA, latitude: 39.04, longitude: -77.49}
    cloudrift_network: {public_ips: none}
    cloudrift_price: {usd_per_hour: "0.40"}
    cloudrift_storage: {select: all}
  hosts:
    gpu-01:
      ansible_host: 192.0.2.11
      ansible_user: ubuntu
      cloudrift_accept_gpu_passthrough: true
    gpu-02:
      ansible_host: 198.51.100.12
      ansible_user: root
      ansible_port: 2222
      ansible_ssh_common_args: -o ProxyJump=admin@gateway.example.com:2200
```

Pass another file with `-i`. If CloudRift should reach a machine at another address than the one you use, set
`rift_ssh_host`, `rift_ssh_user` and `rift_ssh_port` (and `rift_proxy_jump`, `rift_proxy_user`, `rift_proxy_port` for
the gateway) on that machine.

### Without Questions

For scripts or your own coding agent, add `--non-interactive`. The tool then asks nothing: the inventory must hold
every machine's details and all answers, and the API key comes from the `CLOUDRIFT_API_KEY` environment variable. The
disks your `cloudrift_storage` answer selects are formatted without a question, and GPUs are handed over only where
the inventory says `cloudrift_accept_gpu_passthrough: true`. Before anything runs, the tool lists everything that is
missing.

```shell
CLOUDRIFT_API_KEY=... ./cloudrift-self-onboard/self-onboard/onboard.sh --non-interactive
```

Without Python 3.12 to 3.14, a run without questions downloads one only with `--allow-python-download`.

## After It Finishes

Each machine is onboarded at once: it is a node of your provider, in the datacenter you chose, with an instance type
that matches its hardware. Its marketplace listing starts off, so no customer can rent it yet. Switch the listing on in
the [console](https://console.cloudrift.ai), or with `POST /api/v1/nodes/set_marketplace_listing`, when you are ready.

## More Machines

Add the machines to `cloudrift-inventory.yml`, or run the tool with `--add-host` to be asked for them, and run it
again. New machines get the same answers. Machines that are already set up are checked and left as they are. To run
on some machines only, add `--limit` with their names, for example `--limit gpu-02`.

## If Something Fails

If a check or a step failed, fix what the summary names and run the same command again; it continues where it
stopped. The full log is `onboarding/onboard.log`. These flags help:

| Flag | What it does |
|---|---|
| `--check-only` | Runs the checks and the questions only. It changes nothing on the machines. |
| `--submit-only` | Onboards the prepared machines again from the stored data. It changes nothing on the machines. Use it when a machine is prepared but could not be onboarded. |
| `--no-submit` | Prepares the machines but does not onboard them. |
| `--support-bundle` | Writes one archive under `onboarding/` with the inventory, the log and the results. It never contains your API key. |
| `--limit` | Runs on the named machines only. |
| `--api-url` | Uses another CloudRift API endpoint. |

`onboard.sh --help` lists every flag.

For help, email the support archive to [support@cloudrift.ai](mailto:support@cloudrift.ai). Questions are also welcome
on [Discord](https://discord.gg/u8YZZJXdnr), but send files by email only: they contain details of your machines.
Never send your API key or a machine's `/root/.config/cloudrift/credentials.yml`.

## Current Limits

- An earlier version of the tool, which ran on the machine itself, has been tested end to end on CPU-only machines.
  Machines with NVIDIA GPUs are supported by the tool but not yet verified on GPU hardware. All GPUs of a machine
  must be the same model.
- Rentals get no public IP address unless a public range is arranged with CloudRift. Without one, virtual machines
  reach the internet through the machine and are reachable from the machine only.
- There is no one-step undo. To stop renting a machine, run `sudo systemctl disable --now rift` on it. To give the
  GPUs back to the machine, delete `/etc/default/grub.d/99-cloudrift.cfg`, run `sudo update-grub` and reboot.
