import type { FlowerStyle } from '@/settingsCore';

import { AuroraFlower } from './AuroraFlower';
import { Flower } from './Flower';
import { BloomFlower, CloudFlower, DandelionFlower, HorizonFlower, SilkFlower } from './MoreFlowers';
import { RingFlower } from './RingFlower';

export const FLOWER: Record<FlowerStyle, typeof Flower> = {
  petals: Flower, rings: RingFlower, aurora: AuroraFlower,
  silk: SilkFlower, bloom: BloomFlower, dandelion: DandelionFlower, horizon: HorizonFlower, cloud: CloudFlower,
};
