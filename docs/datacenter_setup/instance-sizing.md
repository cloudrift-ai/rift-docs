---
sidebar_position: 5.5
title: VM Instance Sizing
description: Recommended vCPU and RAM per GPU for virtual machines on CloudRift GPU nodes, with a comparison of how much CPU and RAM AWS, GCP, Azure, DigitalOcean, Nebius, CoreWeave and Crusoe leave to the host.
keywords: [CloudRift instance sizing, GPU VM sizing, vCPU per GPU, RAM per GPU, hypervisor overhead, host reserve, instance type, VM node]
---

# VM Instance Sizing

This page recommends how many vCPUs and how much RAM to give each GPU when a node rents out virtual machines. The
sizes are aggressive: they sell almost the whole server and leave little to the host.

They apply to nodes that run nothing but CloudRift VMs and rent whole GPUs. One vCPU is one hardware thread, so a
server with two 48-core CPUs and SMT (Hyper-Threading) has 192 threads.

## Recommended Sizes

Choose vCPUs by the server's thread count and RAM by its installed memory. The two are independent.

### vCPUs per GPU

| Host threads | 8 GPUs: vCPUs per GPU | 8 GPUs: left for the host | 4 GPUs: vCPUs per GPU | 4 GPUs: left for the host |
|---|---|---|---|---|
| 64 | 6 | 16 threads | 14 | 8 threads |
| 96 | 10 | 16 threads | 22 | 8 threads |
| 112 | 12 | 16 threads | 26 | 8 threads |
| 128 | 14 | 16 threads | 30 | 8 threads |
| 192 | 22 | 16 threads | 46 | 8 threads |
| 224 | 26 | 16 threads | 54 | 8 threads |
| 256 | 30 | 16 threads | 62 | 8 threads |
| 384 | 46 | 16 threads | 94 | 8 threads |

For any other server with SMT:

```
vCPUs per GPU = host threads / number of GPUs - 2, rounded down to an even number
```

### RAM per GPU

| Installed RAM | 8 GPUs: RAM per GPU | 8 GPUs: left for the host | 4 GPUs: RAM per GPU | 4 GPUs: left for the host |
|---|---|---|---|---|
| 256 GiB | 24 GiB | 64 GiB | 52 GiB | 48 GiB |
| 384 GiB | 40 GiB | 64 GiB | 84 GiB | 48 GiB |
| 512 GiB | 56 GiB | 64 GiB | 116 GiB | 48 GiB |
| 768 GiB | 88 GiB | 64 GiB | 180 GiB | 48 GiB |
| 1024 GiB | 120 GiB | 64 GiB | 240 GiB | 64 GiB |
| 1536 GiB | 184 GiB | 64 GiB | 368 GiB | 64 GiB |
| 2048 GiB | 244 GiB | 96 GiB | 492 GiB | 80 GiB |
| 3072 GiB | 372 GiB | 96 GiB | 744 GiB | 96 GiB |
| 4096 GiB | 496 GiB | 128 GiB | 992 GiB | 128 GiB |

For any other server:

```
RAM per GPU = (installed RAM x 0.98 - 32 GiB) / number of GPUs, rounded down to a multiple of 4 GiB
```

Linux reports about 2% less memory than is installed, so the formula starts from 98%. It then keeps at least 32 GiB
for Linux, Libvirt and QEMU. "Left for the host" in the table is counted from the installed RAM.

### Example: 8 GPUs, 192 Threads, 2048 GiB

Multiply the size of one GPU by the number of GPUs in the VM:

| GPUs | vCPUs | RAM |
|---|---|---|
| 1 | 22 | 244 GiB |
| 2 | 44 | 488 GiB |
| 4 | 88 | 976 GiB |
| 8 | 176 | 1952 GiB |

If you use [huge pages](./memory), allocate exactly what the VMs take, here 8 x 244 = 1952 pages. A larger pool takes
memory away from the host, and a smaller one leaves the last VM without RAM.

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

The figures come from the providers' public documentation as of December 2026. "Left over" is the capacity of the host
minus the largest VM on it. For the Azure D-series it is the capacity of the host minus the vCPUs that Azure makes
available on it. It is an upper limit on what the hypervisor uses, because part of it may simply be unsold.

### CPU: AWS, GCP and Azure

| Cloud | Instance | Host | VM gets | Left over |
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

| Cloud | Instance | Host CPU | Host threads | VM gets | Left over |
|---|---|---|---|---|---|
| DigitalOcean | H100 | 2x Xeon 8468 (1) | 192 | 160 | 32 (17%) |
| DigitalOcean | MI300X | 2x Xeon 8568Y+ (1) | 192 | 160 | 32 (17%) |
| DigitalOcean | H200 | 2x Xeon 8592+ (1) | 256 | 192 | 64 (25%) |
| Nebius | H100, H200 | 2x Xeon 8468 (2) | 192 | 128 | 64 (33%) |
| Nebius | B200, `us-central1` | 2x Xeon 8580 (2) | 240 | 160 | 80 (33%) |
| Nebius | B200, `me-west1` | 2x Xeon 8570 (2) | 224 | 160 | 64 (29%) |
| Nebius | B300 | 2x Xeon 6776P (2) | 256 | 192 | 64 (25%) |
| CoreWeave | H100 | 2x Xeon 8462Y+ | 128 | 128 | 0, bare metal |
| Crusoe | H100, H200 | Sapphire Rapids, model not published | Unknown | 176 | Unknown |
| Crusoe | MI300X | Genoa, model not published | Unknown | 240 | Unknown |

1. CPU of DigitalOcean's bare-metal product. Assumes that its GPU Droplets run on the same servers.
2. Nebius publishes the CPU model but not the number of sockets. Assumes two.

### RAM

Most providers don't publish the memory of the host, so only these can be compared. Units are the providers' own.

| Cloud | Instance | Host | VM gets | Left over |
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
