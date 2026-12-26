import { CacheModule } from '@nestjs/cache-manager';
import { Module } from '@nestjs/common';
import { SnapshotCache } from './cache/snapshot-cache.js';
import { BcbClient } from './clients/bcb.client.js';
import { BrapiClient } from './clients/brapi.client.js';
import { CoinGeckoClient } from './clients/coingecko.client.js';
import { CvmClient } from './clients/cvm.client.js';
import { InvestmentsRefreshJob } from './investments-refresh.job.js';
import { InvestmentsController } from './investments.controller.js';
import { InvestmentsService } from './investments.service.js';

@Module({
  imports: [CacheModule.register()],
  controllers: [InvestmentsController],
  providers: [
    SnapshotCache,
    CoinGeckoClient,
    BrapiClient,
    BcbClient,
    CvmClient,
    InvestmentsService,
    InvestmentsRefreshJob,
  ],
})
export class InvestmentsModule {}
