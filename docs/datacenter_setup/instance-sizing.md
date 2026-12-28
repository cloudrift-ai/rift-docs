---
sidebar_position: 5.5
title: VM Instance Sizing
description: Recommended vCPU and RAM sizes for virtual machines on CloudRift GPU servers and single-GPU PCs, with a comparison of how much CPU and RAM AWS, GCP, Azure, DigitalOcean, Nebius, CoreWeave and Crusoe leave to the host.
keywords: [CloudRift instance sizing, GPU VM sizing, vCPU per GPU, RAM per GPU, single GPU, consumer PC, hypervisor overhead, host reserve, instance type, VM node]
---

# VM Instance Sizing

This page recommends how many vCPUs and how much RAM to give each GPU when a node rents out virtual machines. The
sizes are aggressive: they sell almost the whole server and leave little to the host.

They apply to nodes that run nothing but CloudRift VMs and rent whole GPUs. One vCPU is one hardware thread, so a
server with two 48-core CPUs and SMT (Hyper-Threading) has 192 threads.

## Recommended Sizes

Choose vCPUs by the server's thread count and RAM by its installed memory. The two are independent. For a PC or
workstation with one GPU, see [Single-GPU Consumer Machines](#single-gpu-consumer-machines).

In the tables, **8×** and **4×** are servers with 8 and 4 GPUs, and **Free** is what stays with the host.

### vCPUs per GPU

| Threads | vCPU (8×) | Free (8×) | vCPU (4×) | Free (4×) |
|---|---|---|---|---|
| 64 | 6 | 16 | 14 | 8 |
| 96 | 10 | 16 | 22 | 8 |
| 112 | 12 | 16 | 26 | 8 |
| 128 | 14 | 16 | 30 | 8 |
| 192 | 22 | 16 | 46 | 8 |
| 224 | 26 | 16 | 54 | 8 |
| 256 | 30 | 16 | 62 | 8 |
| 384 | 46 | 16 | 94 | 8 |

For any other server with SMT:

```
vCPUs per GPU = host threads / number of GPUs - 2, rounded down to an even number
```

### RAM per GPU

All values are in GiB.

| Installed | RAM (8×) | Free (8×) | RAM (4×) | Free (4×) |
|---|---|---|---|---|
| 256 | 24 | 64 | 56 | 32 |
| 384 | 40 | 64 | 88 | 32 |
| 512 | 56 | 64 | 116 | 48 |
| 768 | 88 | 64 | 180 | 48 |
| 1024 | 120 | 64 | 244 | 48 |
| 1536 | 180 | 96 | 368 | 64 |
| 2048 | 244 | 96 | 492 | 80 |
| 3072 | 368 | 128 | 744 | 96 |
| 4096 | 496 | 128 | 996 | 112 |

For any other server:

```
RAM per GPU = (installed RAM x 0.98 - 8 GiB) / number of GPUs - 4 GiB, rounded down to a multiple of 4 GiB
```

Linux reports about 2% less memory than is installed, so the formula starts from 98%. It then keeps 8 GiB for Linux
and Libvirt, and 4 GiB per GPU for QEMU, which needs memory of its own beyond the RAM of the VM. "Free" in the table
is counted from the installed RAM.

### Example: 8 GPUs, 192 Threads, 2048 GiB

Multiply the size of one GPU by the number of GPUs in the VM:

| GPUs | vCPU | RAM, GiB |
|---|---|---|
| 1 | 22 | 244 |
| 2 | 44 | 488 |
| 4 | 88 | 976 |
| 8 | 176 | 1952 |

If you use [huge pages](./memory), allocate exactly what the VMs take, here 8 x 244 = 1952 pages. A larger pool takes
memory away from the host, and a smaller one leaves the last VM without RAM.

### Single-GPU Consumer Machines

Use these sizes to run a high-end gaming or AI PC with one GPU as your own CloudRift node. The machine runs one VM, which
gets the GPU and nearly everything else. RAM is in GiB.

| Threads | RAM | VM vCPU | VM RAM | Free RAM |
|---|---|---|---|---|
| 16 | 32 | 14 | 24 | 8 |
| 16 | 64 | 14 | 56 | 8 |
| 24 | 64 | 22 | 56 | 8 |
| 32 | 64 | 30 | 56 | 8 |
| 32 | 96 | 30 | 84 | 12 |
| 32 | 128 | 30 | 116 | 12 |
| 32 | 192 | 30 | 180 | 12 |

For any other PC:

```
VM vCPU = threads - 2
VM RAM  = installed RAM x 0.97 - 6 GiB, rounded down to a multiple of 4 GiB
```

This keeps about 6 GiB for Linux, Libvirt and QEMU, less than on a server because only one VM runs. The formula starts
from 97% because firmware and integrated graphics take a larger share of a small machine's memory.

- **The VM takes the GPU away from the host.** To keep a local screen while the VM runs, connect it to the CPU's
  integrated graphics.
- **Don't go above 24 GiB on a 32 GiB machine.** Linux sees only about 30 GiB of it, and QEMU can need several GiB beyond
  the RAM of the VM.
- **If you also work on the machine**, or run containers or builds on it, leave at least 8 threads and 16 GiB to the host.
  With 32 threads and 64 GiB, that is a VM of 24 vCPUs and 44 GiB.
- **Below 128 GiB, skip [huge pages](./memory).** CloudRift then doesn't limit VM memory to a pool, so only the size of
  the VM protects the host's share.
- **On Intel CPUs with P-cores and E-cores**, a VM of this size gets both kinds, and they differ in speed.

## Why These Sizes

- **One physical core per GPU stays unsold.** With vCPU pinning, CloudRift reserves one more physical core for the QEMU
  emulator of every VM that is larger than one core. On a 192-thread server with 8 GPUs, a single-GPU VM therefore takes
  22 + 2 = 24 threads, exactly an eighth of the server, and all eight fit.
- **VMs stay on one CPU socket.** When the GPUs are split evenly between two sockets, the VMs of each socket fill that
  socket and none has to spread over both.
- **The host share is in line with other clouds.** 16 threads out of 192 is 8%. GCP leaves the same 16 threads on its
  8-GPU H100 and L4 machines, which gives the same 26 vCPUs per GPU on 224 threads and 12 on 112.

RAM can't be oversold the way CPU can: GPU passthrough pins all memory of a VM for as long as it runs.

## Trade-offs

When every GPU is rented as a separate VM on a node with vCPU pinning, the emulator cores are all that is left. Linux,
storage and networking have no core of their own and share those cores with QEMU. Heavy disk or network traffic can then
slow down I/O in the VMs.

Use smaller sizes when:

- **The host does other work**, such as running storage daemons. Taking 2 vCPUs off every GPU frees another 8 cores on
  an 8-GPU server.
- **QEMU runs out of memory** or the host starts to swap. Take 4 to 8 GiB off every GPU, and shrink the huge page pool to
  match.

Rent out a full node and watch the host's CPU and memory under load before you use a size on more servers.

## Supporting Data: What Other Clouds Leave to the Host

The figures come from the providers' public documentation as of December 2026. **Free** is the capacity of the host
minus the largest VM on it. For the Azure D-series it is the capacity of the host minus the vCPUs that Azure makes
available on it. It is an upper limit on what the hypervisor uses, because part of it may simply be unsold.

### CPU: AWS, GCP and Azure

| Cloud | Instance | Host | VM | Free |
|---|---|---|---|---|
| AWS | `m5.24xlarge`, `c5.24xlarge` | 96 threads | 96 | 0 |
| AWS | `m7i.48xlarge` | 192 threads | 192 | 0 |
| AWS | `m7a.48xlarge` | 192 cores | 192 | 0 |
| AWS | `p4d.24xlarge` (8x A100) | 96 threads (1) | 96 | 0 |
| GCP | `a2-highgpu-8g` (8x A100) | 96 threads | 96 | 0 |
| GCP | `a3-highgpu-8g` (8x H100) | 224 threads | 208 | 16 (7%) |
| GCP | `g2-standard-96` (8x L4) | 112 threads | 96 | 16 (14%) |
| GCP | `n2-standard-128` | 144 threads | 128 | 16 (11%) |
| GCP | `c3d-standard-360` | 384 threads | 360 | 24 (6%) |
| GCP | `c3-standard-176` | 192 threads (2) | 176 | 16 (8%) |
| GCP | `c4d-standard-384` | 384 threads (2) | 384 | 0 |
| Azure | HC44 | 48 cores | 44 | 4 (8%) (3) |
| Azure | HBv3 | 128 cores | 120 | 8 (6%) (3) |
| Azure | HBv4, HX | 192 cores | 176 | 16 (8%) (3) |
| Azure | HBv5 | 384 cores | 368 | 16 (4%) (3) |
| Azure | Dasv5 host | 128 threads | 112 | 16 (13%) |
| Azure | Dasv6 host | 160 threads | 144 | 16 (10%) |
| Azure | Dsv5 host | 128 threads | 119 | 9 (7%) |
| Azure | ND A100 v4 (8x A100) | 128 cores (4) | 96 | 32 (25%) |

1. Inferred from `c5.metal`, which has the same CPU model.
2. Size of the bare-metal instance. GCP's sole-tenant node table lists more physical cores for these two series: 112 for
   C3 and 256 for C4D.
3. Azure states that these cores are reserved for the hypervisor.
4. Assumes two 64-core CPUs. Azure does not publish the size of the host.

### CPU: DigitalOcean, Nebius, CoreWeave and Crusoe

All rows are 8-GPU machines.

| Cloud | GPU | Host CPU | Threads | VM | Free |
|---|---|---|---|---|---|
| DigitalOcean | H100 | 2x Xeon 8468 (1) | 192 | 160 | 32 (17%) |
| DigitalOcean | MI300X | 2x Xeon 8568Y+ (1) | 192 | 160 | 32 (17%) |
| DigitalOcean | H200 | 2x Xeon 8592+ (1) | 256 | 192 | 64 (25%) |
| Nebius | H100, H200 | 2x Xeon 8468 (2) | 192 | 128 | 64 (33%) |
| Nebius | B200, `us-central1` | 2x Xeon 8580 (2) | 240 | 160 | 80 (33%) |
| Nebius | B200, `me-west1` | 2x Xeon 8570 (2) | 224 | 160 | 64 (29%) |
| Nebius | B300 | 2x Xeon 6776P (2) | 256 | 192 | 64 (25%) |
| CoreWeave | H100 | 2x Xeon 8462Y+ | 128 | 128 | 0, bare metal |
| Crusoe | H100, H200 | Sapphire Rapids (3) | Unknown | 176 | Unknown |
| Crusoe | MI300X | Genoa (3) | Unknown | 240 | Unknown |

1. CPU of DigitalOcean's bare-metal product. Assumes that its GPU Droplets run on the same servers.
2. Nebius publishes the CPU model but not the number of sockets. Assumes two.
3. Crusoe publishes the CPU generation but not the model.

### RAM

Most providers don't publish the memory of the host, so only these can be compared. Units are the providers' own.

| Cloud | Instance | Host | VM | Free |
|---|---|---|---|---|
| AWS | `m5.24xlarge` | 384 GiB | 384 GiB | 0 (1) |
| AWS | `m7i.48xlarge`, `m7a.48xlarge` | 768 GiB | 768 GiB | 0 (1) |
| GCP | `c3-standard-176` | 768 GB | 704 GB | 64 GB (8%) |
| GCP | `c3-highmem-176` | 1536 GB | 1408 GB | 128 GB (8%) |
| GCP | `c4d-standard-384` | 1536 GB | 1488 GB | 48 GB (3%) |
| GCP | `c4d-highmem-384` | 3072 GB | 3024 GB | 48 GB (2%) |
| DigitalOcean | H100, H200, MI300X (8 GPUs) | 2048 GiB (2) | 1920 GiB | 128 GiB (6%) |
| Nebius | H100, H200 (8 GPUs) | Unknown | 1600 GiB | Unknown |
| CoreWeave | H100 (8 GPUs) | 2048 GB | 2048 GB | 0, bare metal |
| Crusoe | H100 (8 GPUs) | Unknown | 960 GB | Unknown |

1. Advertised sizes. AWS says that its Nitro System delivers "practically all" of the host's resources, so a small part
   is probably held back.
2. Memory of DigitalOcean's bare-metal product.

### Sources

- **AWS:** [general purpose](https://docs.aws.amazon.com/ec2/latest/instancetypes/gp.html),
  [compute optimized](https://docs.aws.amazon.com/ec2/latest/instancetypes/co.html) and
  [accelerated](https://docs.aws.amazon.com/ec2/latest/instancetypes/ac.html) instances,
  [Nitro System](https://aws.amazon.com/ec2/nitro/)
- **GCP:** [sole-tenant nodes](https://docs.cloud.google.com/compute/docs/nodes/sole-tenant-nodes),
  [general-purpose](https://docs.cloud.google.com/compute/docs/general-purpose-machines) and
  [accelerator-optimized](https://docs.cloud.google.com/compute/docs/accelerator-optimized-machines) machines
- **Azure:** [HC](https://learn.microsoft.com/en-us/azure/virtual-machines/hc-series-overview),
  [HBv3](https://learn.microsoft.com/en-us/azure/virtual-machines/hbv3-series-overview),
  [HBv4](https://learn.microsoft.com/en-us/azure/virtual-machines/hbv4-series-overview),
  [HX](https://learn.microsoft.com/en-us/azure/virtual-machines/hx-series-overview),
  [HBv5](https://learn.microsoft.com/en-us/azure/virtual-machines/hbv5-series-overview),
  [ND A100 v4](https://learn.microsoft.com/en-us/azure/virtual-machines/sizes/gpu-accelerated/ndasra100v4-series),
  [dedicated hosts](https://learn.microsoft.com/en-us/azure/virtual-machines/dedicated-host-general-purpose-skus)
- **DigitalOcean:** [GPU Droplets](https://docs.digitalocean.com/products/droplets/details/features/),
  [bare-metal GPUs](https://docs.digitalocean.com/products/bare-metal-gpus/details/features/)
- **Nebius:** [VM types](https://docs.nebius.com/compute/virtual-machines/types)
- **CoreWeave:** [GPU instances](https://docs.coreweave.com/platform/instances/gpu-instances),
  [H100 instance](https://docs.coreweave.com/platform/instances/gpu/gd-8xh100ib-i128),
  [Kubernetes on bare metal](https://docs.coreweave.com/products/cks)
- **Crusoe:** [VM types](https://docs.crusoecloud.com/compute/virtual-machines/overview)
- **CPU core counts:** Intel [8592+](https://www.intel.com/content/www/us/en/products/sku/237261.html) and
  [6776P](https://www.intel.com/content/www/us/en/products/sku/243691.html),
  [Supermicro](https://www.supermicro.com/en/support/resources/cpu-5th-gen-intel-xeon-scalable) for 8568Y+, 8570 and
  8580, [TOP500](https://top500.org/system/180234) for 8468
