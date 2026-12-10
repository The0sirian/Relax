import type { FlowerStyle } from '@/settingsCore';

import { AuroraFlower } from './AuroraFlower';
import { Flower } from './Flower';
import { BloomFlower, CloudFlower } from './MoreFlowers';
import { RingFlower } from './RingFlower';

export const FLOWER: Record<FlowerStyle, typeof Flower> = {
  petals: Flower, rings: RingFlower, aurora: AuroraFlower,
  bloom: BloomFlower, cloud: CloudFlower,
};
