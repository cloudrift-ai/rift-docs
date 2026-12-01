---
sidebar_position: 1.5
title: Onboard Your Own Machine
description: Set up your own Ubuntu 24.04 machine as a CloudRift node with one command and submit it for review. For compute providers.
keywords: [CloudRift provider, self-onboarding, onboard machine, compute provider, GPU node, CPU node, datacenter setup, rent out GPU]
---

# Onboard Your Own Machine

The self-onboarding tool turns a fresh Ubuntu 24.04 machine into a CloudRift node that rents virtual machines to
CloudRift customers. You run one command on the machine. The tool checks the machine, prepares it, registers it
under your CloudRift account and sends an onboarding request that CloudRift reviews.

:::warning

The tool formats the blank disks you choose, so everything on them is lost. On a machine with NVIDIA GPUs it hands
the GPUs over to the virtual machines: the machine itself can no longer use them, and a screen connected to them
goes dark. The machine reboots once during the setup. Use a machine that does nothing else.

:::

## What You Need

- A fresh machine with Ubuntu 24.04 on x86_64, root access (`sudo`) and an internet connection.
- At least 4 CPU cores, 16 GB of RAM and 100 GB free on the system disk.
- At least one blank disk of about 110 GB or more (no partitions, not mounted). It holds the disks of the virtual machines.
- Virtualization (VT-x or AMD-V) and the IOMMU (VT-d or AMD-Vi) switched on in the BIOS.
- A CloudRift account and an API key. Create the key at [console.cloudrift.ai/keys](https://console.cloudrift.ai/keys).

The tool checks all of this first and prints every check as PASS or FAIL. If a check fails, it changes nothing.

## Run It

Log in to the machine and run:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | sudo bash
```

The script downloads the tool, checks it and unpacks it to `/opt/cloudrift-self-onboard`, then starts the installer.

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

The tool asks for:

- your company name, and a short tag (2 to 12 lower-case letters or digits). Use the same tag on every machine of yours;
- the datacenter: the name of one you already have, or a new one with its city, country and coordinates;
- whether virtual machines get public IP addresses. Answer no unless CloudRift asked you otherwise;
- your price in USD per hour: per GPU on a GPU machine, per machine otherwise;
- which blank disks to format (`all` is usually right), and a typed `yes` to format them;
- on a GPU machine, a typed `yes` to hand the GPUs over to the virtual machines;
- your API key (hidden while you type).

Then it prepares the machine. The machine reboots once in the middle and your connection drops; the setup continues
by itself after the boot. The whole run takes about 15 to 40 minutes.

After the reboot, log in again and check the result:

```shell
sudo /var/lib/rift-self-onboard/tool/self-onboard/install.sh --status
```

It shows whether the setup is still running, finished or failed, and what to do next. When it has finished, it shows
the id and the status of your onboarding request.

## After It Finishes

- **CloudRift reviews the request.** Until it is approved, the machine is not listed on the marketplace.
- **You can test the machine meanwhile.** Before the approval, you, the owner of the account, can rent the machine
  free of charge by naming its node: take the node ID from `rift node list` and pass it as `--node` to
  [`rift instance rent`](../cli-interface/instance-management). No other customer can rent it.
- **The first approval approves you as a provider.** The machine is then listed on the marketplace.
- **Further machines need no review.** Once you are approved, the request of every further machine is accepted at
  once, and you switch the machine's listing on in the [console](https://console.cloudrift.ai) when you are ready.

## More Machines

The tool stores your answers in `/var/lib/rift-self-onboard/input-manifest.yml`. The file holds nothing specific to
the machine. Copy it to the next machine, for example as `answers.yml`, and run the tool there with `--manifest`:

```shell
curl -fsSL https://storage.googleapis.com/cloudrift-releases/stable/self-onboard/self-onboard.sh | sudo bash -s -- --manifest answers.yml
```

With the downloaded bundle, the same is `sudo ./cloudrift-self-onboard/self-onboard/install.sh --manifest answers.yml`.

On a machine with NVIDIA GPUs add `--accept-gpu-passthrough`. With a manifest the tool asks only for the API key.
The disk selection in the file is applied without a question on every machine you run it on, so check each
machine's disks first (`lsblk`).

Do not copy `/var/lib/rift-self-onboard/manifest.yml` to another machine: that file is the request of the machine it
was written on.

## If Something Fails

The tool's own copy stays on the machine at `/var/lib/rift-self-onboard/tool/self-onboard/install.sh`. Run it as
root with one of these flags:

| Flag | What it does |
|---|---|
| `--status` | Shows the outcome of the latest run and the next steps. |
| `--submit-only` | Sends the stored onboarding request again. It changes nothing on the machine. Use it when the machine is prepared but the request could not be sent. |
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
