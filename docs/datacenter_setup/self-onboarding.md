---
sidebar_position: 1.5
title: Onboard Your Own Machine
description: Become a CloudRift provider, then set up your own Ubuntu 24.04 machines as CloudRift nodes with one command each. For compute providers.
keywords: [CloudRift provider, self-onboarding, onboard machine, compute provider, GPU node, CPU node, datacenter setup, rent out GPU]
---

# Onboard Your Own Machine

The self-onboarding tool turns a fresh Ubuntu 24.04 machine into a CloudRift node that rents virtual machines to
CloudRift customers. Onboarding takes two steps:

1. **Become a provider.** You send a request to become a provider once. CloudRift reviews it.
2. **Onboard your machines.** After the approval you run one command on each machine. The tool checks the machine,
   prepares it and adds it to your provider at once, with no further review.

Until your provider request is approved, the tool cannot onboard any machine.

:::warning

The tool formats the blank disks you choose, so everything on them is lost. Without blank disks it uses free space on
the system disk instead and formats nothing. On a machine with NVIDIA GPUs it hands
the GPUs over to the virtual machines: the machine itself can no longer use them, and a screen connected to them
goes dark. The machine reboots once during the setup. Use a machine that does nothing else.

:::

## What You Need

- A fresh machine with Ubuntu 24.04 on x86_64, root access (`sudo`) and an internet connection.
- At least 4 CPU cores and 16 GB of RAM.
- Room for the disks of the virtual machines, in one of these ways:
  - a blank disk (no partitions, not mounted) of about 110 GB or more, and about 100 GB free on the system disk;
  - no blank disk, and about 210 GB free on the system disk.
- Virtualization (VT-x or AMD-V) and the IOMMU (VT-d or AMD-Vi) switched on in the BIOS.
- A CloudRift account and an API key. Create the key at [console.cloudrift.ai/keys](https://console.cloudrift.ai/keys).
- For step 2, an approved provider request (step 1).

The tool checks all of this first and prints every check as PASS or FAIL. If a check fails, it changes nothing.

## Step 1: Become a Provider

Download and unpack the bundle as in [Download the Bundle](#download-the-bundle), then run its provider request
script. You can run it on any machine with python3 and your API key; it needs no root and changes nothing on the
machine:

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

## Step 2: Onboard a Machine

Once your provider is approved, log in to the machine and run:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | sudo bash
```

The script downloads the tool, checks it and unpacks it to `/opt/cloudrift-self-onboard`, then starts the installer.

### Download the Bundle

If you prefer to look at what you run first, download the bundle, check its sha256 and start the installer yourself:

```shell
curl -fLO https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/cloudrift-self-onboard-latest.tar.gz
curl -fLO https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/cloudrift-self-onboard-latest.tar.gz.sha256
sha256sum -c cloudrift-self-onboard-latest.tar.gz.sha256
tar -xzf cloudrift-self-onboard-latest.tar.gz
sudo ./cloudrift-self-onboard/self-onboard/install.sh
```

These URLs go live when the first version of the tool is published.

The bundle contains a `README.md` with the same steps and a `SKILL.md` you can give to your own coding agent.

## What Happens

The tool asks only about the machine:

- the datacenter: the name of one you already have, or a new one with its city, country and coordinates;
- whether virtual machines get public IP addresses. Answer no unless CloudRift asked you otherwise;
- your price in USD per hour: per GPU on a GPU machine, per machine otherwise;
- where the disks of the virtual machines go: which blank disks to format (`all` is usually right, and falls back to
  the system disk when there is no blank disk), or `file` for the system disk. Formatting needs a typed `yes`;
- on a GPU machine, a typed `yes` to hand the GPUs over to the virtual machines;
- your API key (hidden while you type).

Then it prepares the machine. The machine reboots once in the middle and your connection drops; the setup continues
by itself after the boot. The whole run takes about 15 to 40 minutes.

After the reboot, log in again and check the result:

```shell
sudo /var/lib/rift-self-onboard/tool/self-onboard/install.sh --status
```

It shows whether the setup is still running, finished or failed, and what to do next.

## After It Finishes

The machine is onboarded at once: it is a node of your provider, in the datacenter you chose, with an instance type
that matches its hardware. Its marketplace listing starts off, so no customer can rent it yet. Switch the listing on in
the [console](https://console.cloudrift.ai), or with `POST /api/v1/nodes/set_marketplace_listing`, when you are ready.

## More Machines

The tool stores your answers in `/var/lib/rift-self-onboard/input-manifest.yml`. The file holds nothing specific to
the machine. Copy it to the next machine, for example as `answers.yml`, and run the tool there with `--manifest`:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | sudo bash -s -- --manifest answers.yml
```

With the downloaded bundle, the same is `sudo ./cloudrift-self-onboard/self-onboard/install.sh --manifest answers.yml`.

On a machine with NVIDIA GPUs add `--accept-gpu-passthrough`. With a manifest the tool asks only for the API key.
The disk selection in the file is applied without a question on every machine you run it on, so check each
machine's disks and free space first (`lsblk` and `df -h /`).

Do not copy `/var/lib/rift-self-onboard/manifest.yml` to another machine: that file describes the machine it was
written on.

## If Something Fails

The tool's own copy stays on the machine at `/var/lib/rift-self-onboard/tool/self-onboard/install.sh`. Run it as
root with one of these flags:

| Flag | What it does |
|---|---|
| `--status` | Shows the outcome of the latest run and the next steps. |
| `--submit-only` | Onboards the prepared machine again from the stored data. It changes nothing on the machine. Use it when the machine is prepared but could not be onboarded. |
| `--support-bundle` | Writes one archive under `/root/` with the status, the log and your answers. It never contains your API key. |

If a check or a step failed, fix what the message names and run the installer again; it continues where it stopped.
The full log is `/var/log/rift-self-onboard.log`.

For help, email the support archive to [support@cloudrift.ai](mailto:support@cloudrift.ai). Questions are also welcome
on [Discord](https://discord.gg/u8YZZJXdnr), but send files by email only: they contain details of your machine.
Never send your API key or `/root/.config/cloudrift/credentials.yml`.

## Current Limits

- The tool has been tested end to end on CPU-only machines. Machines with NVIDIA GPUs are supported by the tool but
  not yet verified on GPU hardware. All GPUs of a machine must be the same model.
- Rentals get no public IP address unless a public range is arranged with CloudRift. Without one, virtual machines
  reach the internet through the machine and are reachable from the machine only.
- There is no one-step undo. To stop renting the machine, run `sudo systemctl disable --now rift`. To give the GPUs
  back to the machine, delete `/etc/default/grub.d/99-cloudrift.cfg`, run `sudo update-grub` and reboot.
