import { Global, Module } from '@nestjs/common';
import { FirebaseAdminService } from './firebase-admin.service';
import { FirebaseUserService } from './firebase-user.service';

@Global()
@Module({
  providers: [FirebaseAdminService, FirebaseUserService],
  exports: [FirebaseAdminService, FirebaseUserService],
})
export class FirebaseModule {}
