import { Inject, Injectable, OnModuleInit, Optional } from '@nestjs/common';
import { z } from 'zod';
import { Db,audit,emit,lock,bodyHash,type Tx } from '../common/db';
import { parse,uuid,version,reason,fail,pageQuery,paged } from '../common/errors';
import { Actor,scope,tenantIds,requirePlatform } from '../auth/permissions';
import { EmailService } from '../auth/email';
import { FcmService, maskPushToken } from '../outbox/fcm.service';
import { ENSURE_DEVICE_PUSH_TOKEN_SQL } from '../outbox/outbox.service';
import { NotificationRulesService } from '../outbox/notification-rules.service';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

@Injectable()
export class EngagementService implements OnModuleInit {
  constructor(
    @Inject(Db) readonly db: Db,
    @Optional() @Inject(EmailService) private readonly email?: EmailService,
    @Optional() @Inject(FcmService) private readonly fcm?: FcmService,
    @Optional() @Inject(NotificationRulesService) private readonly notificationRules?: NotificationRulesService,
  ) {}

  private extractDeliverableEmail(value?: string | null): string | null {
    const clean = value?.trim().toLowerCase();
    return clean && EMAIL_RE.test(clean) ? clean : null;
  }

  private async notifyUserSupportReply(params: {
    id: string;
    email?: string | null;
    recipientName?: string | null;
    ticketTitle: string;
    messageText: string;
    hasAttachment?: boolean;
  }) {
    const to = this.extractDeliverableEmail(params.email);
    if (!to || !this.email) return;
    try {
      await this.email.sendSupportReplyNotification({
        id: params.id,
        email: to,
        recipientName: params.recipientName,
        ticketTitle: params.ticketTitle,
        messageText: params.messageText,
        hasAttachment: params.hasAttachment,
      });
    } catch (err: any) {
      console.error('[EngagementService] Support email notification failed:', err?.message || err);
    }
  }
  async onModuleInit(){
    if (typeof (this.db as unknown as { $executeRawUnsafe?: unknown })?.$executeRawUnsafe !== 'function') return;
    for (const stmt of [
      'ALTER TABLE "SupportMessage" ADD COLUMN IF NOT EXISTS "imageUrl" TEXT',
      'ALTER TABLE "SupportMessage" ADD COLUMN IF NOT EXISTS "isEdited" BOOLEAN NOT NULL DEFAULT false',
      'ALTER TABLE "SupportMessage" ADD COLUMN IF NOT EXISTS "deletedForUser" BOOLEAN NOT NULL DEFAULT false',
      'ALTER TABLE "SupportTicket" ADD COLUMN IF NOT EXISTS "assignedToUserId" UUID, ADD COLUMN IF NOT EXISTS "assignedByUserId" UUID, ADD COLUMN IF NOT EXISTS "assignedAt" TIMESTAMP(3)',
      'CREATE INDEX IF NOT EXISTS "SupportTicket_assignedToUserId_status_idx" ON "SupportTicket"("assignedToUserId", "status")',
      'CREATE INDEX IF NOT EXISTS "SupportTicket_sanatoriumId_status_idx" ON "SupportTicket"("sanatoriumId", "status")',
      ...ENSURE_DEVICE_PUSH_TOKEN_SQL,
    ]) {
      await this.db.$executeRawUnsafe(stmt).catch(()=>{});
    }
  }
  private async recipients(actor:Actor,ids:string[]){
    if(actor.kind==='CUSTOMER')fail('PERMISSION_DENIED','Ruxsat yo‘q',403);
    if(actor.kind!=='SUPERADMIN'){
      const tenants=tenantIds(actor,'messages.send')??[];
      if(!tenants.length)fail('PERMISSION_DENIED','Xabar yuborish uchun ruxsat yo‘q',403);
    }
    if(!ids.length) return [];
    const uniqueIds = [...new Set(ids)];
    const users=await this.db.user.findMany({where:{id:{in:uniqueIds},status:'ACTIVE'},select:{id:true,kind:true}});
    if(actor.kind!=='SUPERADMIN'&&users.length!==uniqueIds.length)fail('RECIPIENT_INVALID','Qabul qiluvchini tekshiring',422);
    if(actor.kind!=='SUPERADMIN'){
      const tenants=tenantIds(actor,'messages.send')??[];
      const nonSuperadminIds=users.filter(u=>u.kind!=='SUPERADMIN').map(u=>u.id);
      if(nonSuperadminIds.length){
        const members=await this.db.membership.findMany({where:{userId:{in:nonSuperadminIds},sanatoriumId:{in:tenants},status:'ACTIVE'},select:{userId:true}});
        if(new Set(members.map(m=>m.userId)).size!==new Set(nonSuperadminIds).size)fail('PERMISSION_DENIED','Boshqa sanatoriyaga yubora olmaysiz',403);
      }
    }
    return [...new Set(users.map(u=>u.id))];
  }
  async broadcast(actor:Actor,body:unknown){
    requirePlatform(actor,'announcements.broadcast');
    const i=parse(z.object({
      target:z.enum(['ALL','CUSTOMERS','PARTNERS']).optional(),
      sanatorium_ids:z.array(uuid).max(100).optional(),
      roles:z.array(z.enum(['DIRECTOR','RECEPTION','ACCOUNTANT'])).max(10).optional(),
      recipient_ids:z.array(uuid).max(50000).optional(),
      title:z.string().min(2).max(150),
      body:z.string().min(1).max(10000),
      kind:z.enum(['MESSAGE','WARNING']),
      asset_ids:z.array(uuid).max(10).default([])
    }).strict(),body);
    const target = i.target ?? 'PARTNERS';
    const recipientSet = new Set<string>();
    if (i.recipient_ids && i.recipient_ids.length > 0) {
      const explicitUsers = await this.db.user.findMany({
        where: {
          id: { in: [...new Set(i.recipient_ids)] },
          status: 'ACTIVE',
          ...(target === 'CUSTOMERS' ? { kind: 'CUSTOMER' } : target === 'PARTNERS' ? { kind: 'STAFF' } : {}),
        },
        select: { id: true },
      });
      for (const u of explicitUsers) recipientSet.add(u.id);
    } else {
      if (target === 'PARTNERS' || target === 'ALL') {
        const hasSanFilter = Boolean(i.sanatorium_ids?.length);
        const hasRoleFilter = Boolean(i.roles?.length);
        const members = await this.db.membership.findMany({
          where: {
            status: 'ACTIVE',
            ...(hasSanFilter ? { sanatoriumId: { in: i.sanatorium_ids } } : {}),
            ...(hasRoleFilter ? { role: { in: i.roles } } : {}),
          },
          select: { userId: true },
        });
        for (const m of members) recipientSet.add(m.userId);
        if (!hasSanFilter && !hasRoleFilter && this.db.user?.findMany) {
          const allActiveStaff = await this.db.user.findMany({
            where: { kind: 'STAFF', status: 'ACTIVE' },
            select: { id: true },
          });
          for (const s of allActiveStaff) recipientSet.add(s.id);
        }
      }
      if (target === 'CUSTOMERS' || target === 'ALL') {
        const customers = await this.db.user.findMany({
          where: { kind: 'CUSTOMER', status: 'ACTIVE' },
          select: { id: true },
        });
        for (const c of customers) recipientSet.add(c.id);
      }
    }
    return this.send(actor,{
      title:i.title,
      body:i.body,
      kind:i.kind,
      asset_ids:i.asset_ids,
      recipient_ids:[...recipientSet]
    });
  }
  async send(actor:Actor,body:unknown){
    if(actor.kind==='CUSTOMER')fail('PERMISSION_DENIED','Ruxsat yo‘q',403);
    if(actor.kind!=='SUPERADMIN'&&!(tenantIds(actor,'messages.send')??[]).length){
      fail('PERMISSION_DENIED','Xabar yuborish uchun ruxsat yo‘q',403);
    }
    const i=parse(z.object({
      title:z.string().min(2).max(150),
      body:z.string().min(1).max(10000),
      kind:z.enum(['MESSAGE','WARNING']).default('MESSAGE'),
      asset_ids:z.array(uuid).max(10).default([]),
      recipient_ids:z.array(uuid).max(50000)
    }).strict(),body);
    const ids=await this.recipients(actor,i.recipient_ids);
    for(const id of i.asset_ids){const file=await this.db.mediaAsset.findUnique({where:{id}});if(!file)fail('NOT_FOUND','Fayl topilmadi',404);scope(actor,file.sanatoriumId,'sanatorium.profile.edit');}
    return this.db.atomic(async tx=>{
      const m=await tx.message.create({data:{senderId:actor.id,title:i.title,body:i.body,kind:i.kind,assetIds:i.asset_ids}});
      if(ids.length){
        await tx.messageRecipient.createMany({data:ids.map(userId=>({messageId:m.id,userId}))});
      }
      const ev=await emit(tx,'message.created',{message_id:m.id,title:i.title,body:i.body,kind:i.kind,recipient_ids:ids});
      const allowInApp = this.notificationRules
        ? await this.notificationRules.isChannelEnabled('message.created', 'IN_APP', tx)
        : true;
      if(allowInApp&&ids.length&&ev?.id&&(tx as any).notificationDelivery?.createMany){
        const now=new Date();
        await (tx as any).notificationDelivery.createMany({
          data:ids.map(userId=>({
            eventId:ev.id,
            userId,
            channel:'IN_APP',
            status:'SENT',
            sentAt:now,
            payload:{topic:'message.created',message_id:m.id,title:i.title,body:i.body,kind:i.kind,recipient_ids:ids},
          })),
          skipDuplicates:true,
        });
      }
      await audit(tx,actor.id,'message.sent',m.id,undefined,undefined,{recipient_count:ids.length});
      return m;
    });
  }
  async messages(actor:Actor,query:unknown){
    const i=parse(pageQuery.extend({ box: z.enum(['inbox', 'sent']).optional() }).strict(), query);
    const box = i.box ?? (actor.kind === 'SUPERADMIN' ? 'sent' : 'inbox');
    const roleLabelMap: Record<string, string> = {
      RECEPTION: 'Resepshn',
      DIRECTOR: 'Direktor',
      ACCOUNTANT: 'Hisobchi',
    };
    if (box === 'sent') {
      const [messages, total] = await Promise.all([
        this.db.message.findMany({
          where: { senderId: actor.id },
          skip: (i.page - 1) * i.limit,
          take: i.limit,
          orderBy: { createdAt: 'desc' },
        }),
        this.db.message.count({ where: { senderId: actor.id } }),
      ]);
      const msgIds = messages.map(m => m.id);
      const receipts = msgIds.length > 0
        ? await this.db.messageRecipient.findMany({ where: { messageId: { in: msgIds } } })
        : [];
      const recipientUserIds = [...new Set(receipts.map(r => r.userId))];
      const [users, memberships, sanatoriums, recentDeliveries] = await Promise.all([
        recipientUserIds.length && this.db.user?.findMany
          ? this.db.user.findMany({
              where: { id: { in: recipientUserIds } },
              select: { id: true, publicId: true, name: true, kind: true, status: true, phone: true, email: true, login: true, avatarUrl: true },
            })
          : [],
        recipientUserIds.length && this.db.membership?.findMany
          ? this.db.membership.findMany({
              where: { userId: { in: recipientUserIds }, status: 'ACTIVE' },
              select: { userId: true, sanatoriumId: true, role: true },
            })
          : [],
        this.db.sanatorium?.findMany
          ? this.db.sanatorium.findMany({
              select: { id: true, name: true },
              take: 200,
            })
          : [],
        recipientUserIds.length && msgIds.length && this.db.notificationDelivery?.findMany
          ? this.db.notificationDelivery.findMany({
              where: { userId: { in: recipientUserIds }, channel: { in: ['IN_APP', 'TELEGRAM'] } },
              orderBy: { id: 'desc' },
              take: 2000,
            })
          : [],
      ]);
      const userMap = new Map(users.map(u => [u.id, u]));
      const sanMap = new Map(sanatoriums.map(s => [s.id, s.name]));
      const memberMap = new Map<string, { sanatoriumId: string; role: string }>();
      for (const mem of memberships) {
        if (!memberMap.has(mem.userId)) memberMap.set(mem.userId, mem);
      }
      const msgIdSet = new Set(msgIds);
      const deliveryMap = new Map<string, { inApp?: any; telegram?: any }>();
      for (const d of recentDeliveries) {
        const p = (d.payload ?? {}) as Record<string, any>;
        const mid = typeof p.message_id === 'string' ? p.message_id : null;
        if (!mid || !msgIdSet.has(mid)) continue;
        const key = `${mid}:${d.userId}`;
        const cur = deliveryMap.get(key) ?? {};
        if (d.channel === 'IN_APP' && !cur.inApp) cur.inApp = d;
        if (d.channel === 'TELEGRAM' && !cur.telegram) cur.telegram = d;
        deliveryMap.set(key, cur);
      }

      const data = messages.map(m => {
        const recs = receipts.filter(r => r.messageId === m.id);
        let customerTotal = 0;
        let customerDelivered = 0;
        let customerRead = 0;
        let partnerTotal = 0;
        let partnerDelivered = 0;
        let partnerTelegramSent = 0;
        let partnerRead = 0;
        let partnerAccepted = 0;
        const sanBreakdown = new Map<string, { id: string; name: string; total: number; read: number; accepted: number }>();

        const detailedRecipients = recs.map(r => {
          const u = userMap.get(r.userId);
          const mem = memberMap.get(r.userId);
          const deliv = deliveryMap.get(`${m.id}:${r.userId}`);
          const effectiveReadAt = r.readAt ?? deliv?.inApp?.readAt ?? null;
          const isCustomer = u?.kind === 'CUSTOMER';
          const inAppDelivered = Boolean(deliv?.inApp ? deliv.inApp.status === 'SENT' : true);
          const tgStatus = deliv?.telegram?.status ?? null;
          const sanId = mem?.sanatoriumId ?? null;
          const sanName = sanId ? (sanMap.get(sanId) ?? 'Sanatoriya') : null;

          if (isCustomer) {
            customerTotal++;
            if (inAppDelivered) customerDelivered++;
            if (effectiveReadAt) customerRead++;
          } else {
            partnerTotal++;
            if (inAppDelivered) partnerDelivered++;
            if (tgStatus === 'SENT') partnerTelegramSent++;
            if (effectiveReadAt) partnerRead++;
            if (r.acceptedAt) partnerAccepted++;
            if (sanId && sanName) {
              const prev = sanBreakdown.get(sanId) ?? { id: sanId, name: sanName, total: 0, read: 0, accepted: 0 };
              prev.total++;
              if (effectiveReadAt) prev.read++;
              if (r.acceptedAt) prev.accepted++;
              sanBreakdown.set(sanId, prev);
            }
          }

          return {
            userId: r.userId,
            publicId: u?.publicId ?? null,
            name: u?.name || (isCustomer ? 'Mobil mijoz' : 'Hamkor xodim'),
            kind: u?.kind || 'CUSTOMER',
            phone: u?.phone ?? null,
            email: u?.email ?? (u?.login?.includes('@') ? u.login : null),
            login: u?.login ?? null,
            avatarUrl: u?.avatarUrl ?? null,
            sanatoriumId: sanId,
            sanatoriumName: sanName,
            role: mem?.role ?? null,
            roleLabel: mem?.role ? (roleLabelMap[mem.role] ?? mem.role) : (u?.kind === 'SUPERADMIN' ? 'Superadmin' : 'Ilova mijozi'),
            inAppStatus: deliv?.inApp?.status ?? 'SENT',
            telegramStatus: tgStatus,
            readAt: effectiveReadAt,
            acceptedAt: r.acceptedAt ?? null,
          };
        });

        const totalRead = customerRead + partnerRead;
        const targetAudience =
          customerTotal > 0 && partnerTotal > 0
            ? 'ALL'
            : customerTotal > 0
              ? 'CUSTOMERS'
              : partnerTotal > 0
                ? 'PARTNERS'
                : 'EMPTY';

        return {
          id: m.id,
          messageId: m.id,
          direction: 'sent',
          message: m,
          targetAudience,
          recipientCount: recs.length,
          readCount: totalRead,
          acceptedCount: recs.filter(r => r.acceptedAt).length,
          customerStats: {
            total: customerTotal,
            delivered: customerDelivered,
            read: customerRead,
          },
          partnerStats: {
            total: partnerTotal,
            delivered: partnerDelivered,
            telegramSent: partnerTelegramSent,
            read: partnerRead,
            accepted: partnerAccepted,
            sanatoriums: [...sanBreakdown.values()],
          },
          recipients: detailedRecipients,
          readAt: null as Date | null,
          acceptedAt: null as Date | null,
          createdAt: m.createdAt,
        };
      });
      return paged(data, total, i.page, i.limit);
    }
    const [receipts, total] = await Promise.all([
      this.db.messageRecipient.findMany({where:{userId:actor.id},skip:(i.page-1)*i.limit,take:i.limit,orderBy:{id:'desc'}}),
      this.db.messageRecipient.count({where:{userId:actor.id}}),
    ]);
    const messages=receipts.length
      ? await this.db.message.findMany({where:{id:{in:receipts.map(r=>r.messageId)}}})
      : [];
    const senderIds=[...new Set(messages.map(m=>m.senderId))];
    const [senders, senderMemberships, sanatoriums] = await Promise.all([
      senderIds.length && this.db.user?.findMany
        ? this.db.user.findMany({
            where: { id: { in: senderIds } },
            select: { id: true, publicId: true, name: true, kind: true, avatarUrl: true },
          })
        : [],
      senderIds.length && this.db.membership?.findMany
        ? this.db.membership.findMany({
            where: { userId: { in: senderIds }, status: 'ACTIVE' },
            select: { userId: true, sanatoriumId: true, role: true },
          })
        : [],
      this.db.sanatorium?.findMany
        ? this.db.sanatorium.findMany({ select: { id: true, name: true }, take: 200 })
        : [],
    ]);
    const senderMap = new Map(senders.map(s => [s.id, s]));
    const sanMap = new Map(sanatoriums.map(s => [s.id, s.name]));
    const senderMemMap = new Map(senderMemberships.map(m => [m.userId, m]));

    return paged(
      receipts.map(r => {
        const m = messages.find(msg => msg.id === r.messageId);
        const s = m ? senderMap.get(m.senderId) : undefined;
        const sm = m ? senderMemMap.get(m.senderId) : undefined;
        return {
          ...r,
          direction: 'inbox',
          message: m,
          createdAt: m?.createdAt ?? null,
          sender: s
            ? {
                id: s.id,
                publicId: s.publicId ?? null,
                name: s.kind === 'SUPERADMIN' ? 'Sihhat.uz Platforma Ma’muriyati' : s.name,
                rawName: s.name,
                kind: s.kind,
                avatarUrl: s.avatarUrl ?? null,
                roleLabel: s.kind === 'SUPERADMIN' ? 'Superadmin' : (sm?.role ? (roleLabelMap[sm.role] ?? sm.role) : 'Xodim'),
                sanatoriumName: sm?.sanatoriumId ? (sanMap.get(sm.sanatoriumId) ?? null) : null,
              }
            : null,
        };
      }),
      total,
      i.page,
      i.limit,
    );
  }
  async receipt(actor:Actor,id:string,body:unknown){
    parse(uuid,id);
    const i=parse(z.object({accepted:z.boolean().default(false)}).strict(),body);
    const r=await this.db.messageRecipient.findUnique({where:{messageId_userId:{messageId:id,userId:actor.id}}});
    if(!r)fail('NOT_FOUND','Xabar topilmadi',404);
    const now=new Date();
    const updated=await this.db.messageRecipient.update({
      where:{id:r.id},
      data:{readAt:r.readAt??now,acceptedAt:i.accepted?(r.acceptedAt??now):r.acceptedAt}
    });
    if(this.db.notificationDelivery?.findMany){
      const unreadNotifs=await this.db.notificationDelivery.findMany({
        where:{userId:actor.id,channel:'IN_APP',readAt:null},
        take:100,
      });
      const matchIds=unreadNotifs
        .filter(n=>((n.payload??{}) as Record<string,any>).message_id===id)
        .map(n=>n.id);
      if(matchIds.length){
        await this.db.notificationDelivery.updateMany({
          where:{id:{in:matchIds}},
          data:{readAt:now},
        });
      }
    }
    return updated;
  }
  async verifyDelivery(actor:Actor,id:string){
    parse(uuid,id);
    const m=await this.db.message.findUnique({where:{id}});
    if(!m)fail('NOT_FOUND','Xabar topilmadi',404);
    if(actor.kind!=='SUPERADMIN'&&m.senderId!==actor.id)fail('PERMISSION_DENIED','Ruxsat yo‘q',403);
    const receipts=await this.db.messageRecipient.findMany({where:{messageId:id}});
    const userIds=[...new Set(receipts.map(r=>r.userId))];
    const users=userIds.length
      ? await this.db.user.findMany({where:{id:{in:userIds}},select:{id:true,kind:true,status:true}})
      : [];
    const userMap=new Map(users.map(u=>[u.id,u]));

    let event = this.db.outboxEvent?.findFirst
      ? await this.db.outboxEvent.findFirst({
          where: { topic: 'message.created' },
          orderBy: { createdAt: 'desc' },
        })
      : null;
    if (event && ((event.payload ?? {}) as Record<string, any>).message_id !== id) {
      const recentEvents = await this.db.outboxEvent.findMany({
        where: { topic: 'message.created' },
        orderBy: { createdAt: 'desc' },
        take: 100,
      });
      event = recentEvents.find(e => ((e.payload ?? {}) as Record<string, any>).message_id === id) ?? null;
    }
    if (!event && this.db.outboxEvent?.create) {
      event = await this.db.outboxEvent.create({
        data: {
          topic: 'message.created',
          payload: { message_id: m.id, title: m.title, body: m.body, kind: m.kind, recipient_ids: userIds },
          processedAt: new Date(),
        },
      });
    }

    const existingDeliveries = userIds.length && this.db.notificationDelivery?.findMany
      ? await this.db.notificationDelivery.findMany({
          where: { userId: { in: userIds }, channel: { in: ['IN_APP', 'TELEGRAM'] } },
          orderBy: { id: 'desc' },
          take: 2000,
        })
      : [];
    const inAppByUser = new Map<string, any>();
    const tgByUser = new Map<string, any>();
    for (const d of existingDeliveries) {
      const p = (d.payload ?? {}) as Record<string, any>;
      if (p.message_id !== id) continue;
      if (d.channel === 'IN_APP' && !inAppByUser.has(d.userId)) inAppByUser.set(d.userId, d);
      if (d.channel === 'TELEGRAM' && !tgByUser.has(d.userId)) tgByUser.set(d.userId, d);
    }

    let repairedDeliveries = 0;
    let syncedReads = 0;
    const now = new Date();
    const allowInAppRepair = this.notificationRules
      ? await this.notificationRules.isChannelEnabled('message.created', 'IN_APP')
      : true;
    for (const r of receipts) {
      const existingInApp = inAppByUser.get(r.userId);
      if (!existingInApp && allowInAppRepair && event?.id && this.db.notificationDelivery?.upsert) {
        const created = await this.db.notificationDelivery.upsert({
          where: { eventId_userId_channel: { eventId: event.id, userId: r.userId, channel: 'IN_APP' } },
          create: {
            eventId: event.id,
            userId: r.userId,
            channel: 'IN_APP',
            status: 'SENT',
            sentAt: now,
            readAt: r.readAt ?? null,
            payload: { topic: 'message.created', message_id: m.id, title: m.title, body: m.body, kind: m.kind, recipient_ids: userIds },
          },
          update: { status: 'SENT', sentAt: now },
        });
        inAppByUser.set(r.userId, created);
        repairedDeliveries++;
      } else if (existingInApp) {
        if (existingInApp.readAt && !r.readAt) {
          await this.db.messageRecipient.update({ where: { id: r.id }, data: { readAt: existingInApp.readAt } });
          r.readAt = existingInApp.readAt;
          syncedReads++;
        } else if (r.readAt && !existingInApp.readAt) {
          await this.db.notificationDelivery.update({ where: { id: existingInApp.id }, data: { readAt: r.readAt } });
          existingInApp.readAt = r.readAt;
          syncedReads++;
        }
      }
    }

    let customerTotal = 0, customerDelivered = 0, customerRead = 0;
    let partnerTotal = 0, partnerDelivered = 0, partnerTelegram = 0, partnerRead = 0, partnerAccepted = 0;
    for (const r of receipts) {
      const u = userMap.get(r.userId);
      const inApp = inAppByUser.get(r.userId);
      const tg = tgByUser.get(r.userId);
      const isRead = Boolean(r.readAt || inApp?.readAt);
      if (u?.kind === 'CUSTOMER') {
        customerTotal++;
        if (inApp) customerDelivered++;
        if (isRead) customerRead++;
      } else {
        partnerTotal++;
        if (inApp) partnerDelivered++;
        if (tg) partnerTelegram++;
        if (isRead) partnerRead++;
        if (r.acceptedAt) partnerAccepted++;
      }
    }

    return {
      verified: true,
      messageId: m.id,
      title: m.title,
      totalRecipients: receipts.length,
      repairedDeliveries,
      syncedReads,
      customers: {
        total: customerTotal,
        deliveredInApp: customerDelivered,
        read: customerRead,
      },
      partners: {
        total: partnerTotal,
        deliveredInApp: partnerDelivered,
        telegramQueued: partnerTelegram,
        read: partnerRead,
        accepted: partnerAccepted,
      },
    };
  }
  async deleteMessage(actor:Actor,id:string){
    parse(uuid,id);
    const m=await this.db.message.findUnique({where:{id}});
    if(!m)fail('NOT_FOUND','Xabar topilmadi',404);
    if(actor.kind!=='SUPERADMIN'&&m.senderId!==actor.id)fail('PERMISSION_DENIED','Faqat o‘zingiz yuborgan xabarni o‘chira olasiz',403);
    return this.db.atomic(async tx=>{
      await tx.messageRecipient.deleteMany({where:{messageId:id}});
      await tx.message.delete({where:{id}});
      await audit(tx,actor.id,'message.deleted',id,undefined,{title:m.title,kind:m.kind});
      return {success:true,id};
    });
  }
  async task(actor:Actor,body:unknown,key?:string){
    const i=parse(z.object({sanatorium_id:uuid,assigned_to:uuid,title:z.string().min(2).max(150),body:z.string().min(1).max(5000),due_at:z.iso.datetime()}).strict(),body);scope(actor,i.sanatorium_id,'tasks.manage');
    const run=async(tx:Tx)=>{if(!await tx.membership.findFirst({where:{sanatoriumId:i.sanatorium_id,userId:i.assigned_to,status:'ACTIVE'}})||!await tx.user.findFirst({where:{id:i.assigned_to,status:'ACTIVE',kind:'STAFF'}}))fail('NOT_FOUND','Faol xodim topilmadi',404);const t=await tx.task.create({data:{sanatoriumId:i.sanatorium_id,assignedBy:actor.id,assignedTo:i.assigned_to,title:i.title,body:i.body,dueAt:new Date(i.due_at)}});await emit(tx,'task.assigned',{task_id:t.id,recipient_ids:[i.assigned_to]});await audit(tx,actor.id,'task.assigned',t.id,i.sanatorium_id);return t;};
    return key?this.db.idempotent(actor.id,'task.create',key,i,run):this.db.atomic(run);
  }
  async tasks(actor:Actor){const ids=tenantIds(actor,'tasks.manage');const where=actor.kind==='SUPERADMIN'?{}:{OR:[{assignedTo:actor.id},{sanatoriumId:{in:ids??[]}}]};return this.db.task.findMany({where,orderBy:{dueAt:'asc'},take:200});}
  async taskReply(actor:Actor,id:string,body:unknown){parse(uuid,id);const i=parse(z.object({version,status:z.enum(['ACCEPTED','COMPLETED']),reply:z.string().max(5000).optional()}).strict(),body);return this.db.atomic(async tx=>{const t=await tx.task.findUnique({where:{id}});if(!t||(t.assignedTo!==actor.id&&actor.kind!=='SUPERADMIN'))fail('NOT_FOUND','Vazifa topilmadi',404);scope(actor,t.sanatoriumId);const from=i.status==='ACCEPTED'?'ASSIGNED':'ACCEPTED';const changed=await tx.task.updateMany({where:{id,version:i.version,status:from},data:{status:i.status,reply:i.reply,version:{increment:1}}});if(!changed.count)fail('VERSION_CONFLICT','Vazifa holati o‘zgargan');await audit(tx,actor.id,'task.updated',id,t.sanatoriumId,undefined,i);return tx.task.findUniqueOrThrow({where:{id}});});}
  async survey(actor:Actor,body:unknown){
    requirePlatform(actor,'announcements.broadcast');
    const i=parse(z.object({title:z.string().min(2).max(150),recipient_ids:z.array(uuid).min(1).max(1000).optional(),sanatorium_ids:z.array(uuid).min(1).max(100).optional(),questions:z.array(z.object({id:z.string().regex(/^[a-z_]{1,40}$/),label:z.string().min(1).max(300),type:z.enum(['TEXT','BOOLEAN','NUMBER']),required:z.boolean()}).strict()).min(1).max(30)}).strict(),body);
    if((!!i.recipient_ids)===(!!i.sanatorium_ids))fail('RECIPIENT_REQUIRED','Anketa yuboriladigan sanatoriyalarni belgilang',422);
    let recipients=i.recipient_ids;
    if(i.sanatorium_ids){
      const selected=[...new Set(i.sanatorium_ids)];
      if(await this.db.sanatorium.count({where:{id:{in:selected}}})!==selected.length)fail('RECIPIENT_INVALID','Sanatoriyani tekshiring',422);
      const members=await this.db.membership.findMany({where:{sanatoriumId:{in:selected},status:'ACTIVE'},select:{userId:true}});
      const users=await this.db.user.findMany({where:{id:{in:members.map(m=>m.userId)},status:'ACTIVE',kind:'STAFF'},select:{id:true}});
      recipients=users.map(u=>u.id);
    }
    if(!recipients?.length)fail('RECIPIENT_REQUIRED','Tanlangan sanatoriyalarda faol xodim yo‘q',422);
    const ids=await this.recipients(actor,recipients);
    if(new Set(i.questions.map(q=>q.id)).size!==i.questions.length)fail('QUESTION_ID_DUPLICATE','Savol IDlari takrorlanmasin',422);
    return this.db.atomic(async tx=>{await lock(tx,`survey:${actor.id}:${i.title}`);const previous=await tx.survey.findFirst({where:{createdBy:actor.id,title:i.title},orderBy:{version:'desc'}});const s=await tx.survey.create({data:{title:i.title,createdBy:actor.id,questions:i.questions,recipientIds:ids,version:(previous?.version??0)+1}});await emit(tx,'survey.created',{survey_id:s.id,recipient_ids:ids});await audit(tx,actor.id,'survey.created',s.id,undefined,undefined,{sanatorium_ids:i.sanatorium_ids,recipient_count:ids.length});return s;});
  }
  async surveys(actor:Actor){
    const surveys=await this.db.survey.findMany({where:actor.kind==='SUPERADMIN'?{}:{recipientIds:{has:actor.id}},take:100,orderBy:{createdAt:'desc'}});
    const responses=await this.db.surveyResponse.findMany({where:{surveyId:{in:surveys.map(s=>s.id)},...(actor.kind==='SUPERADMIN'?{}:{userId:actor.id})}});
    return surveys.map(s=>{const response=responses.find(r=>r.surveyId===s.id&&r.userId===actor.id&&r.surveyVersion===s.version);return {...s,answered:!!response,response:response?{answers:response.answers,createdAt:response.createdAt}:null,...(actor.kind==='SUPERADMIN'?{response_count:responses.filter(r=>r.surveyId===s.id&&r.surveyVersion===s.version).length}:{})};});
  }
  async answer(actor:Actor,id:string,body:unknown){parse(uuid,id);const i=parse(z.object({version,answers:z.record(z.string(),z.union([z.string().max(5000),z.boolean(),z.number()]))}).strict(),body);const s=await this.db.survey.findUnique({where:{id}});if(!s||!s.recipientIds.includes(actor.id))fail('NOT_FOUND','Anketa topilmadi',404);if(s.version!==i.version)fail('VERSION_CONFLICT','Anketa versiyasi mos emas');const questions=s.questions as {id:string;type:string;required:boolean}[];for(const q of questions){const value=i.answers[q.id];if(q.required&&(value===undefined||value===''))fail('ANSWER_REQUIRED',`${q.id} savoliga javob kerak`,422);if(value!==undefined&&typeof value!=={TEXT:'string',BOOLEAN:'boolean',NUMBER:'number'}[q.type])fail('ANSWER_TYPE_INVALID',`${q.id} javob turini tekshiring`,422);}if(Object.keys(i.answers).some(k=>!questions.some(q=>q.id===k)))fail('ANSWER_UNKNOWN','Noma’lum savolga javob bor',422);return this.db.atomic(async tx=>{await lock(tx,`survey-response:${id}:${actor.id}`);const saved=await tx.surveyResponse.findUnique({where:{surveyId_userId:{surveyId:id,userId:actor.id}}});if(saved){if(saved.surveyVersion===i.version&&bodyHash(saved.answers)===bodyHash(i.answers))return saved;fail('ANSWER_ALREADY_SAVED','Bu anketaga javob berilgan');}return tx.surveyResponse.create({data:{surveyId:id,userId:actor.id,surveyVersion:s.version,answers:i.answers}});});}
  async review(actor:Actor,body:unknown){const i=parse(z.object({booking_id:uuid,rating:z.number().int().min(1).max(5),text:z.string().trim().min(3).max(3000)}).strict(),body);const b=await this.db.booking.findUnique({where:{id:i.booking_id}});if(!b||b.userId!==actor.id||b.status!=='CHECKED_OUT')fail('REVIEW_NOT_ALLOWED','Faqat o‘z yakunlangan yashashingiz uchun sharh yozing',403);return this.db.review.create({data:{bookingId:b.id,sanatoriumId:b.sanatoriumId,userId:actor.id,rating:i.rating,text:i.text}});}
  async reviewList(actor:Actor,query:unknown){const i=parse(pageQuery.extend({sanatorium_id:uuid.optional()}).strict(),query);if(i.sanatorium_id)scope(actor,i.sanatorium_id,'reviews.reply');const ids=tenantIds(actor,'reviews.reply');const where={...(ids?{sanatoriumId:{in:ids}}:{}),...(i.sanatorium_id?{sanatoriumId:i.sanatorium_id}:{})};const [data,total]=await Promise.all([this.db.review.findMany({where,take:i.limit,skip:(i.page-1)*i.limit,orderBy:{createdAt:'desc'}}),this.db.review.count({where})]);return paged(data,total,i.page,i.limit);}
  async reviewReply(actor:Actor,id:string,body:unknown){parse(uuid,id);const i=parse(z.object({reply:z.string().trim().min(3).max(3000)}).strict(),body);const r=await this.db.review.findUnique({where:{id}});if(!r)fail('NOT_FOUND','Sharh topilmadi',404);scope(actor,r.sanatoriumId,'reviews.reply');return this.db.atomic(async tx=>{const result=await tx.review.update({where:{id},data:{reply:i.reply}});await audit(tx,actor.id,'review.replied',id,r.sanatoriumId);return result;});}
  async moderateReview(actor:Actor,id:string,body:unknown){requirePlatform(actor,'reviews.moderate');parse(uuid,id);const i=parse(z.object({status:z.enum(['PUBLISHED','HIDDEN']),reason}).strict(),body);return this.db.atomic(async tx=>{const r=await tx.review.update({where:{id},data:{status:i.status,moderationReason:i.reason}});await audit(tx,actor.id,'review.moderated',id,r.sanatoriumId,undefined,i);return r;});}
  async supportRecipients(actor: Actor) {
    const [sanatoriums, memberships, superadmins] = await Promise.all([
      this.db.sanatorium?.findMany
        ? this.db.sanatorium.findMany({
            where: { status: { not: 'ARCHIVED' } },
            select: { id: true, name: true, status: true },
            orderBy: { name: 'asc' },
            take: 200,
          })
        : [],
      this.db.membership?.findMany
        ? this.db.membership.findMany({
            where: { status: 'ACTIVE' },
            select: { id: true, userId: true, sanatoriumId: true, role: true },
            take: 500,
          })
        : [],
      this.db.user?.findMany
        ? this.db.user.findMany({
            where: { kind: 'SUPERADMIN', status: 'ACTIVE' },
            select: { id: true, name: true, avatarUrl: true },
            take: 20,
          })
        : [],
    ]);
    const sanMap = new Map(sanatoriums.map(s => [s.id, s.name]));
    const staffUserIds = [...new Set(memberships.map(m => m.userId))];
    const staffUsers = staffUserIds.length && this.db.user?.findMany
      ? await this.db.user.findMany({
          where: { id: { in: staffUserIds }, status: 'ACTIVE', kind: 'STAFF' },
          select: { id: true, publicId: true, name: true, phone: true, login: true, email: true, avatarUrl: true },
        })
      : [];
    const staffUserMap = new Map(staffUsers.map(u => [u.id, u]));
    const roleLabelMap: Record<string, string> = {
      RECEPTION: 'Resepshn',
      DIRECTOR: 'Direktor',
      ACCOUNTANT: 'Hisobchi',
    };
    const staff = memberships
      .map(m => {
        const u = staffUserMap.get(m.userId);
        if (!u || !sanMap.has(m.sanatoriumId)) return null;
        return {
          id: u.id,
          publicId: u.publicId ?? null,
          name: u.name,
          phone: u.phone,
          login: u.login,
          email: u.email ?? (u.login?.includes('@') ? u.login : null),
          avatarUrl: u.avatarUrl ?? null,
          role: m.role,
          roleLabel: roleLabelMap[m.role] ?? m.role,
          sanatoriumId: m.sanatoriumId,
          sanatoriumName: sanMap.get(m.sanatoriumId) ?? 'Sanatoriya',
        };
      })
      .filter(Boolean);

    const [customers, totalCustomerCount] = await Promise.all([
      actor.kind === 'SUPERADMIN' && this.db.user?.findMany
        ? this.db.user.findMany({
            where: { kind: 'CUSTOMER', status: 'ACTIVE' },
            select: { id: true, publicId: true, name: true, phone: true, login: true, email: true, avatarUrl: true },
            orderBy: { createdAt: 'desc' },
            take: 300,
          })
        : [],
      actor.kind === 'SUPERADMIN' && this.db.user?.count
        ? this.db.user.count({ where: { kind: 'CUSTOMER', status: 'ACTIVE' } })
        : 0,
    ]);

    return {
      sanatoriums,
      staff,
      superadmins: superadmins.map(a => ({
        id: a.id,
        name: a.name || 'Superadmin',
        avatarUrl: a.avatarUrl ?? null,
        role: 'SUPERADMIN',
        roleLabel: 'Platforma Admin',
      })),
      customers,
      counts: {
        totalCustomers: totalCustomerCount || customers.length,
        totalPartners: new Set(staff.map((s: any) => s.id)).size,
        totalSanatoriums: sanatoriums.length,
      },
    };
  }
  async ticket(actor:Actor,body:unknown,key?:string){
    const i=parse(z.object({
      title:z.string().trim().min(2).max(150),
      text:z.string().max(5000).default(''),
      imageUrl:z.string().max(10_000_000).nullish(),
      booking_id:uuid.nullish(),
      sanatorium_id:uuid.nullish(),
      target_user_id:uuid.nullish(),
      target_role:z.enum(['RECEPTION','DIRECTOR','ACCOUNTANT']).nullish()
    }).strict(),body);
    const defaultPlaceholder = i.imageUrl?.startsWith('data:video/')
      ? '🎬 Video'
      : (i.imageUrl?.startsWith('data:image/') ? '📷 Rasm' : (i.imageUrl ? '📎 Fayl' : ''));
    const msgText = i.text.trim() || defaultPlaceholder;
    if (!msgText) fail('VALIDATION_ERROR', 'Xabar matni yoki biriktirilgan fayl kiritilishi shart', 422);
    // Mijoz (ilova foydalanuvchisi) murojaati doimo markaziy Superadminga tushadi;
    // Superadmin o‘zi javob beradi yoki zarur bo‘lsa sanatoriya xodimiga biriktiradi.
    const isCustomerActor = actor.kind === 'CUSTOMER';
    let tenant = isCustomerActor ? undefined : (i.sanatorium_id ?? undefined);
    let resolvedTargetUserId = isCustomerActor ? undefined : (i.target_user_id ?? undefined);
    const effectiveTargetRole = isCustomerActor ? undefined : (i.target_role ?? undefined);
    if(i.booking_id){
      const b=await this.db.booking.findUnique({where:{id:i.booking_id}});
      if(!b)fail('NOT_FOUND','Bron topilmadi',404);
      if(isCustomerActor){
        if(b.userId!==actor.id)fail('NOT_FOUND','Bron topilmadi',404);
      }else{
        scope(actor,b.sanatoriumId,'support.read');
        tenant=b.sanatoriumId;
      }
    }
    if(resolvedTargetUserId && this.db.user?.findUnique){
      const targetUser = await this.db.user.findUnique({where:{id:resolvedTargetUserId},select:{id:true,kind:true,status:true}});
      if(!targetUser) fail('NOT_FOUND','Qabul qiluvchi topilmadi',404);
      if(!tenant && targetUser.kind === 'STAFF' && this.db.membership?.findFirst){
        const m = await this.db.membership.findFirst({where:{userId:targetUser.id,status:'ACTIVE'},select:{sanatoriumId:true}});
        if(m) tenant = m.sanatoriumId;
      }
    }
    if(!resolvedTargetUserId && effectiveTargetRole && tenant && this.db.membership?.findFirst){
      const roleMember = await this.db.membership.findFirst({
        where:{sanatoriumId:tenant,role:effectiveTargetRole,status:'ACTIVE'},
        select:{userId:true}
      });
      if(roleMember) resolvedTargetUserId = roleMember.userId;
    }
    if(!tenant && actor.kind === 'STAFF' && resolvedTargetUserId){
      const ownTenants = tenantIds(actor,'support.read') ?? [];
      if(ownTenants.length) tenant = ownTenants[0];
    }
    let createdInThisCall = false;
    const run=async(tx:Tx)=>{
      const ticketUserId = (!isCustomerActor && resolvedTargetUserId) ? resolvedTargetUserId : actor.id;
      const t=await tx.supportTicket.create({data:{userId:ticketUserId,sanatoriumId:tenant,bookingId:i.booking_id??undefined,title:i.title}});
      await tx.supportMessage.create({data:{ticketId:t.id,userId:actor.id,text:msgText,imageUrl:i.imageUrl??null}});
      await audit(tx,actor.id,'support.opened',t.id,tenant);
      const admins=await tx.user.findMany({where:{kind:'SUPERADMIN',status:'ACTIVE'},select:{id:true}});
      const staffRecipients = !isCustomerActor && tenant && tx.membership?.findMany
        ? await tx.membership.findMany({
            where:{
              sanatoriumId:tenant,
              status:'ACTIVE',
              ...(effectiveTargetRole ? {role:effectiveTargetRole} : {role:{in:['RECEPTION','DIRECTOR']}})
            },
            select:{userId:true}
          })
        : [];
      const recipients=[...new Set([
        ...admins.map(a=>a.id),
        ...(ticketUserId!==actor.id?[ticketUserId]:[]),
        ...(resolvedTargetUserId&&resolvedTargetUserId!==actor.id?[resolvedTargetUserId]:[]),
        ...staffRecipients.map(s=>s.userId).filter(uid=>uid!==actor.id)
      ])];
      await emit(tx,'support.opened',{
        ticket_id:t.id,
        title:t.title,
        text:msgText,
        sanatorium_id:tenant??null,
        target_user_id:resolvedTargetUserId??null,
        target_role:effectiveTargetRole??null,
        recipient_ids:recipients
      });
      createdInThisCall = true;
      return t;
    };
    const ticket = await (key?this.db.idempotent(actor.id,'support.open',key,i,run):this.db.atomic(run));
    const notifyTargetId = resolvedTargetUserId && resolvedTargetUserId !== actor.id ? resolvedTargetUserId : (ticket.userId !== actor.id ? ticket.userId : null);
    if (createdInThisCall && notifyTargetId) {
      const targetUser = await this.db.user.findUnique({
        where: { id: notifyTargetId },
        select: { id: true, name: true, login: true, email: true },
      });
      await this.notifyUserSupportReply({
        id: ticket.id,
        email: targetUser?.email ?? targetUser?.login,
        recipientName: targetUser?.name,
        ticketTitle: ticket.title,
        messageText: msgText,
        hasAttachment: Boolean(i.imageUrl),
      });
    }
    return ticket;
  }
  async ticketAssign(actor:Actor,id:string,body:unknown){
    if(actor.kind!=='SUPERADMIN') fail('PERMISSION_DENIED','Murojaatni faqat Superadmin biriktira oladi',403);
    parse(uuid,id);
    const i=parse(z.object({
      assigned_to_user_id:uuid.nullish(),
      sanatorium_id:uuid.nullish(),
      note:z.string().trim().max(500).optional(),
    }).strict(),body??{});
    const existing=await this.db.supportTicket.findUnique({where:{id}});
    if(!existing) fail('NOT_FOUND','Murojaat topilmadi',404);

    let nextAssignedUserId: string | null = null;
    let nextSanatoriumId: string | null = null;
    let assignedUser: { id: string; name: string; email: string | null; login: string | null } | null = null;
    let sanatoriumName: string | null = null;
    let notifyRecipientIds: string[] = [];

    if (i.assigned_to_user_id) {
      const staffUser = await this.db.user.findUnique({
        where: { id: i.assigned_to_user_id },
        select: { id: true, name: true, kind: true, status: true, email: true, login: true },
      });
      if (!staffUser || staffUser.kind !== 'STAFF' || staffUser.status !== 'ACTIVE') {
        fail('INVALID_ASSIGNEE', 'Tanlangan foydalanuvchi faol sanatoriya xodimi emas', 422);
      }
      const membership = await this.db.membership.findFirst({
        where: {
          userId: staffUser.id,
          status: 'ACTIVE',
          ...(i.sanatorium_id ? { sanatoriumId: i.sanatorium_id } : {}),
        },
        select: { sanatoriumId: true, role: true },
      });
      if (!membership) {
        fail('INVALID_ASSIGNEE', 'Tanlangan xodimning faol sanatoriya biriktiruvi topilmadi', 422);
      }
      const san = await this.db.sanatorium.findUnique({
        where: { id: membership.sanatoriumId },
        select: { id: true, name: true, status: true },
      });
      if (!san || san.status === 'ARCHIVED') {
        fail('NOT_FOUND', 'Sanatoriya topilmadi', 404);
      }
      nextAssignedUserId = staffUser.id;
      nextSanatoriumId = san.id;
      assignedUser = staffUser;
      sanatoriumName = san.name;
      notifyRecipientIds = [staffUser.id];
    } else if (i.sanatorium_id) {
      const san = await this.db.sanatorium.findUnique({
        where: { id: i.sanatorium_id },
        select: { id: true, name: true, status: true },
      });
      if (!san || san.status === 'ARCHIVED') {
        fail('NOT_FOUND', 'Sanatoriya topilmadi', 404);
      }
      nextSanatoriumId = san.id;
      sanatoriumName = san.name;
      const members = await this.db.membership.findMany({
        where: { sanatoriumId: san.id, status: 'ACTIVE', role: { in: ['DIRECTOR', 'RECEPTION'] } },
        select: { userId: true },
      });
      notifyRecipientIds = [...new Set(members.map(m => m.userId))];
    }

    const now = new Date();
    const isUnassign = !nextAssignedUserId && !nextSanatoriumId;
    await this.db.atomic(async tx => {
      await lock(tx, `support-ticket:${id}`);
      await tx.supportTicket.update({
        where: { id },
        data: {
          assignedToUserId: nextAssignedUserId,
          assignedByUserId: isUnassign ? null : actor.id,
          assignedAt: isUnassign ? null : now,
          sanatoriumId: nextSanatoriumId,
        },
      });
      await audit(
        tx,
        actor.id,
        isUnassign ? 'support.unassigned' : 'support.assigned',
        id,
        nextSanatoriumId ?? existing.sanatoriumId ?? undefined,
        {
          assigned_to_user_id: (existing as any).assignedToUserId ?? null,
          sanatorium_id: existing.sanatoriumId ?? null,
        },
        {
          assigned_to_user_id: nextAssignedUserId,
          assigned_to_name: assignedUser?.name ?? null,
          sanatorium_id: nextSanatoriumId,
          sanatorium_name: sanatoriumName,
          note: i.note ?? null,
        },
      );
      if (!isUnassign && notifyRecipientIds.length) {
        const payload = {
          ticket_id: existing.id,
          title: existing.title,
          sanatorium_id: nextSanatoriumId,
          sanatorium_name: sanatoriumName,
          assigned_to_user_id: nextAssignedUserId,
          assigned_to_name: assignedUser?.name ?? null,
          note: i.note ?? null,
          recipient_ids: notifyRecipientIds,
        };
        const ev = await emit(tx, 'support.assigned', payload);
        const allowAssignInApp = this.notificationRules
          ? await this.notificationRules.isChannelEnabled('support.assigned', 'IN_APP', tx)
          : true;
        if (allowAssignInApp && ev?.id && (tx as any).notificationDelivery?.createMany) {
          await (tx as any).notificationDelivery.createMany({
            data: notifyRecipientIds.map(userId => ({
              eventId: ev.id,
              userId,
              channel: 'IN_APP',
              status: 'SENT',
              sentAt: now,
              payload: { topic: 'support.assigned', ...payload },
            })),
            skipDuplicates: true,
          });
        }
      }
    });

    if (assignedUser) {
      const allowAssignEmail = this.notificationRules
        ? await this.notificationRules.isChannelEnabled('support.assigned', 'EMAIL')
        : true;
      if (allowAssignEmail) {
        await this.notifyUserSupportReply({
          id: `${id}-assign-${now.getTime()}`,
          email: assignedUser.email ?? assignedUser.login,
          recipientName: assignedUser.name,
          ticketTitle: existing.title,
          messageText: i.note
            ? `Superadmin ushbu mijoz murojaatini sizga biriktirdi. Izoh: ${i.note}`
            : 'Superadmin ushbu mijoz murojaatini sizga biriktirdi. Iltimos, Hamkorlar panelining «Yordam va jonli chat» bo‘limida javob bering.',
        });
      }
    }

    return this.ticketGet(actor, id);
  }
  async tickets(actor:Actor){
    const ids=tenantIds(actor,'support.read');
    const directorTenants = actor.kind === 'STAFF'
      ? (actor.memberships ?? []).filter(m => m.status === 'ACTIVE' && m.role === 'DIRECTOR').map(m => m.sanatoriumId)
      : [];
    const authoredRows = actor.kind !== 'SUPERADMIN' && this.db.supportMessage?.findMany
      ? await this.db.supportMessage.findMany({
          where: { userId: actor.id },
          select: { ticketId: true },
          take: 200,
        })
      : [];
    const authoredIds = [...new Set(authoredRows.map(r => r.ticketId))];
    const tickets = await this.db.supportTicket.findMany({
      where:actor.kind==='SUPERADMIN'
        ? {}
        : actor.kind==='CUSTOMER'
          ? (authoredIds.length ? {OR:[{userId:actor.id},{id:{in:authoredIds}}]} : {userId:actor.id})
          : {
              OR:[
                {userId:actor.id},
                {assignedToUserId:actor.id},
                ...(ids?.length ? [{sanatoriumId:{in:ids}, assignedToUserId:null}] : []),
                ...(directorTenants.length ? [{sanatoriumId:{in:directorTenants}}] : []),
                ...(authoredIds.length ? [{id:{in:authoredIds}}] : []),
              ]
            },
      take:200,
      orderBy:{createdAt:'desc'}
    });
    if(!tickets.length) return [];
    const userIds = [...new Set(tickets.map(t => t.userId))];
    const assignedUserIds = [...new Set(tickets.map(t => (t as any).assignedToUserId).filter(Boolean) as string[])];
    const bookingIds = [...new Set(tickets.map(t => t.bookingId).filter(Boolean) as string[])];
    const ticketIds = tickets.map(t => t.id);

    const isSuperAdmin = actor.kind === 'SUPERADMIN';
    const now = new Date();
    const onlineCutoff = new Date(now.getTime() - 180_000);
    const superadminUser = !isSuperAdmin && this.db.user.findFirst
      ? await this.db.user.findFirst({ where: { kind: 'SUPERADMIN', status: 'ACTIVE' }, select: { id: true, name: true, avatarUrl: true } })
      : null;

    const bookings = bookingIds.length && this.db.booking?.findMany
      ? await this.db.booking.findMany({
          where: { id: { in: bookingIds } },
          select: { id: true, reference: true, sanatoriumId: true, checkIn: true, checkOut: true, status: true },
        })
      : [];
    const sanatoriumIds = [...new Set([
      ...tickets.map(t => t.sanatoriumId).filter(Boolean) as string[],
      ...bookings.map(b => b.sanatoriumId).filter(Boolean) as string[],
    ])];

    const [sanatoriums, messages, sanatoriumStaffMembers] = await Promise.all([
      sanatoriumIds.length && this.db.sanatorium?.findMany ? this.db.sanatorium.findMany({
        where: { id: { in: sanatoriumIds } },
        select: { id: true, name: true }
      }) : [],
      this.db.supportMessage.findMany({
        where: { ticketId: { in: ticketIds }, ...(isSuperAdmin ? {} : { deletedForUser: false }) },
        orderBy: { createdAt: 'desc' },
      }),
      (sanatoriumIds.length || assignedUserIds.length) && this.db.membership?.findMany ? this.db.membership.findMany({
        where: {
          status: 'ACTIVE',
          OR: [
            ...(sanatoriumIds.length ? [{ sanatoriumId: { in: sanatoriumIds } }] : []),
            ...(assignedUserIds.length ? [{ userId: { in: assignedUserIds } }] : []),
          ],
        },
        select: { userId: true, sanatoriumId: true, role: true },
      }) : [],
    ]);

    const allUserIds = [...new Set([
      ...userIds,
      ...assignedUserIds,
      ...messages.map(m => m.userId),
      ...sanatoriumStaffMembers.map(m => m.userId),
      ...(superadminUser ? [superadminUser.id] : []),
    ])];

    const [users, activeSessions] = await Promise.all([
      allUserIds.length ? this.db.user.findMany({
        where: { id: { in: allUserIds } },
        select: { id: true, publicId: true, name: true, phone: true, login: true, email: true, avatarUrl: true, kind: true, status: true }
      }) : [],
      allUserIds.length && this.db.session?.findMany ? this.db.session.findMany({
        where: {
          userId: { in: allUserIds },
          revokedAt: null,
          refreshExpiresAt: { gt: now },
          lastActivityAt: { gt: onlineCutoff },
        },
        orderBy: { lastActivityAt: 'desc' },
        select: { userId: true, lastActivityAt: true, channel: true },
      }) : []
    ]);

    const userMap = new Map(users.map(u => [u.id, u]));
    const sanatoriumMap = new Map(sanatoriums.map(s => [s.id, s.name]));
    const bookingMap = new Map(bookings.map(b => [b.id, {
      ...b,
      sanatoriumName: b.sanatoriumId ? sanatoriumMap.get(b.sanatoriumId) ?? null : null,
    }]));
    const onlineMap = new Map<string, { isOnline: boolean; lastSeenAt: Date }>();
    for (const s of activeSessions as Array<{ userId: string; lastActivityAt: Date }>) {
      if (!onlineMap.has(s.userId)) {
        onlineMap.set(s.userId, { isOnline: true, lastSeenAt: s.lastActivityAt });
      }
    }
    const lastMsgMap = new Map<string, string>();
    const ticketMsgsMap = new Map<string, typeof messages>();
    for (const m of messages) {
      if (!lastMsgMap.has(m.ticketId)) {
        lastMsgMap.set(m.ticketId, m.text);
      }
      const arr = ticketMsgsMap.get(m.ticketId) ?? [];
      arr.push(m);
      ticketMsgsMap.set(m.ticketId, arr);
    }

    const defaultSuperadminPeer = !isSuperAdmin ? {
      id: superadminUser?.id ?? null,
      name: 'Superadmin',
      kind: 'SUPERADMIN',
      avatarUrl: superadminUser?.avatarUrl ?? null,
      isOnline: superadminUser ? (onlineMap.get(superadminUser.id)?.isOnline ?? false) : false,
    } : null;

    const roleLabelMap: Record<string, string> = {
      RECEPTION: 'Resepshn',
      DIRECTOR: 'Direktor',
      ACCOUNTANT: 'Hisobchi',
    };

    return tickets.map(t => {
      const tMsgs = ticketMsgsMap.get(t.id) ?? [];
      const firstAuthorId = tMsgs.length ? tMsgs[tMsgs.length - 1].userId : t.userId;
      const otherPartyId = t.userId === actor.id && firstAuthorId !== actor.id ? firstAuthorId : t.userId;
      const u = userMap.get(otherPartyId) ?? userMap.get(t.userId);
      const isEmail = Boolean(u?.email || u?.login?.includes('@'));
      const email = u?.email ?? (isEmail ? u?.login ?? null : null);
      const realName = u?.name && u.name !== 'Mijoz' && u.name !== 'User' ? u.name : null;
      const display = realName || u?.phone || email || u?.login || (u?.kind === 'CUSTOMER' ? 'Mobil mijoz' : 'Murojaat');
      const presence = u ? onlineMap.get(u.id) : undefined;
      const sanName = t.sanatoriumId ? sanatoriumMap.get(t.sanatoriumId) ?? null : null;

      const assignedId = (t as any).assignedToUserId ?? null;
      const assignedUser = assignedId ? userMap.get(assignedId) : null;
      const assignedMem = assignedUser
        ? (sanatoriumStaffMembers.find(m => m.userId === assignedUser.id && (!t.sanatoriumId || m.sanatoriumId === t.sanatoriumId))
          ?? sanatoriumStaffMembers.find(m => m.userId === assignedUser.id))
        : null;
      const assignedSanId = t.sanatoriumId ?? assignedMem?.sanatoriumId ?? null;
      const assignedSanName = assignedSanId ? (sanatoriumMap.get(assignedSanId) ?? sanName) : sanName;
      const assignedStaff = assignedUser ? {
        id: assignedUser.id,
        publicId: (assignedUser as any).publicId ?? null,
        name: assignedUser.name,
        avatarUrl: assignedUser.avatarUrl ?? null,
        role: assignedMem?.role ?? null,
        roleLabel: assignedMem?.role ? (roleLabelMap[assignedMem.role] ?? assignedMem.role) : 'Sanatoriya xodimi',
        sanatoriumId: assignedSanId,
        sanatoriumName: assignedSanName,
        isOnline: onlineMap.get(assignedUser.id)?.isOnline ?? false,
      } : null;

      let ticketPeer: any = defaultSuperadminPeer;
      if (!isSuperAdmin && actor.kind === 'CUSTOMER') {
        if (assignedStaff) {
          ticketPeer = {
            id: assignedStaff.id,
            name: assignedStaff.name,
            kind: 'STAFF',
            role: assignedStaff.role,
            roleLabel: assignedStaff.roleLabel,
            sanatoriumId: assignedStaff.sanatoriumId,
            sanatoriumName: assignedStaff.sanatoriumName,
            avatarUrl: assignedStaff.avatarUrl,
            isOnline: assignedStaff.isOnline,
          };
        } else if (t.sanatoriumId) {
          const staffReply = tMsgs.find(m => m.userId !== actor.id && userMap.get(m.userId)?.kind === 'STAFF');
          const fallbackMember = sanatoriumStaffMembers.find(m => m.sanatoriumId === t.sanatoriumId && m.role === 'RECEPTION')
            ?? sanatoriumStaffMembers.find(m => m.sanatoriumId === t.sanatoriumId);
          const staffUser = staffReply ? userMap.get(staffReply.userId) : (fallbackMember ? userMap.get(fallbackMember.userId) : null);
          ticketPeer = {
            id: staffUser?.id ?? null,
            name: staffUser?.name ?? sanName ?? 'Sanatoriya xodimi',
            kind: 'STAFF',
            sanatoriumId: t.sanatoriumId,
            sanatoriumName: sanName,
            avatarUrl: staffUser?.avatarUrl ?? null,
            isOnline: staffUser ? (onlineMap.get(staffUser.id)?.isOnline ?? false) : false,
          };
        }
      }

      return {
        ...t,
        assignedToUserId: assignedId,
        assignedAt: (t as any).assignedAt ?? null,
        assignedStaff,
        sender: u ? {
          id: u.id,
          name: u.name,
          phone: u.phone,
          login: u.login,
          email,
          avatarUrl: u.avatarUrl ?? null,
          isOnline: presence?.isOnline ?? false,
          lastSeenAt: presence?.lastSeenAt ?? null,
          kind: u.kind,
          status: u.status,
          displayName: display,
        } : null,
        senderDisplay: display,
        peer: ticketPeer,
        sanatoriumName: sanName,
        booking: t.bookingId ? bookingMap.get(t.bookingId) ?? null : null,
        lastMessage: lastMsgMap.get(t.id) ?? null,
      };
    });
  }
  async ticketGet(actor:Actor,id:string){
    parse(uuid,id);
    const t=await this.db.supportTicket.findUnique({where:{id}});
    if(!t)fail('NOT_FOUND','Murojaat topilmadi',404);
    const rawMessages = await this.db.supportMessage.findMany({where:{ticketId:id},orderBy:{createdAt:'asc'}});
    const hasAuthoredMessage = rawMessages.some(m => m.userId === actor.id);
    const assignedToId = (t as any).assignedToUserId ?? null;
    if(actor.kind==='CUSTOMER'){
      if(t.userId!==actor.id && !hasAuthoredMessage)fail('NOT_FOUND','Murojaat topilmadi',404);
    }else if(actor.kind!=='SUPERADMIN' && t.userId!==actor.id && assignedToId!==actor.id && !hasAuthoredMessage){
      if(!t.sanatoriumId)fail('NOT_FOUND','Murojaat topilmadi',404);
      if(assignedToId){
        const isDirectorOfSan = (actor.memberships ?? []).some(m => m.sanatoriumId === t.sanatoriumId && m.status === 'ACTIVE' && m.role === 'DIRECTOR');
        if(!isDirectorOfSan) fail('NOT_FOUND','Murojaat topilmadi',404);
      }else{
        scope(actor,t.sanatoriumId,'support.read');
      }
    }
    const isSuperAdmin = actor.kind === 'SUPERADMIN';
    const messages = isSuperAdmin ? rawMessages : rawMessages.filter(m => !m.deletedForUser);
    const sanatoriumStaffMembers = (t.sanatoriumId || assignedToId) && this.db.membership?.findMany
      ? await this.db.membership.findMany({
          where: {
            status: 'ACTIVE',
            OR: [
              ...(t.sanatoriumId ? [{ sanatoriumId: t.sanatoriumId }] : []),
              ...(assignedToId ? [{ userId: assignedToId }] : []),
            ],
          },
          select: { userId: true, sanatoriumId: true, role: true },
        })
      : [];
    const userIds = [...new Set([
      t.userId,
      ...(assignedToId ? [assignedToId] : []),
      ...messages.map(m => m.userId),
      ...sanatoriumStaffMembers.map(m => m.userId),
    ])];
    const now = new Date();
    const onlineCutoff = new Date(now.getTime() - 180_000);
    const superadminUser = !isSuperAdmin && this.db.user.findFirst
      ? await this.db.user.findFirst({ where: { kind: 'SUPERADMIN', status: 'ACTIVE' }, select: { id: true, name: true, avatarUrl: true } })
      : null;
    const onlineTargetIds = [...new Set([...userIds, ...(superadminUser ? [superadminUser.id] : [])])];

    const [users, sanatorium, rawBooking, activeSessions] = await Promise.all([
      this.db.user.findMany({
        where: { id: { in: userIds } },
        select: { id: true, publicId: true, name: true, phone: true, login: true, email: true, avatarUrl: true, kind: true, status: true }
      }),
      t.sanatoriumId && this.db.sanatorium?.findUnique ? this.db.sanatorium.findUnique({ where: { id: t.sanatoriumId }, select: { id: true, name: true } }) : null,
      t.bookingId && this.db.booking?.findUnique ? this.db.booking.findUnique({ where: { id: t.bookingId }, select: { id: true, reference: true, sanatoriumId: true, checkIn: true, checkOut: true, status: true } }) : null,
      onlineTargetIds.length && this.db.session?.findMany ? this.db.session.findMany({
        where: {
          userId: { in: onlineTargetIds },
          revokedAt: null,
          refreshExpiresAt: { gt: now },
          lastActivityAt: { gt: onlineCutoff },
        },
        orderBy: { lastActivityAt: 'desc' },
        select: { userId: true, lastActivityAt: true, channel: true },
      }) : []
    ]);
    const bookingSanatorium = rawBooking?.sanatoriumId
      ? (rawBooking.sanatoriumId === t.sanatoriumId
          ? sanatorium
          : (this.db.sanatorium?.findUnique ? await this.db.sanatorium.findUnique({ where: { id: rawBooking.sanatoriumId }, select: { id: true, name: true } }) : null))
      : null;
    const booking = rawBooking ? { ...rawBooking, sanatoriumName: bookingSanatorium?.name ?? null } : null;

    const userMap = new Map(users.map(u => [u.id, u]));
    const onlineMap = new Map<string, { isOnline: boolean; lastSeenAt: Date }>();
    for (const s of activeSessions as Array<{ userId: string; lastActivityAt: Date }>) {
      if (!onlineMap.has(s.userId)) {
        onlineMap.set(s.userId, { isOnline: true, lastSeenAt: s.lastActivityAt });
      }
    }
    const firstAuthorId = messages.length ? messages[0].userId : t.userId;
    const otherPartyId = t.userId === actor.id && firstAuthorId !== actor.id ? firstAuthorId : t.userId;
    const senderUser = userMap.get(otherPartyId) ?? userMap.get(t.userId) ?? null;
    const isEmail = Boolean(senderUser?.email || senderUser?.login?.includes('@'));
    const senderEmail = senderUser?.email ?? (isEmail ? senderUser?.login ?? null : null);
    const realName = senderUser?.name && senderUser.name !== 'Mijoz' ? senderUser.name : null;
    const display = realName || senderUser?.phone || senderEmail || senderUser?.login || (senderUser?.kind === 'CUSTOMER' ? 'Mobil mijoz' : 'Murojaat');
    const senderPresence = senderUser ? onlineMap.get(senderUser.id) : undefined;

    const sender = senderUser ? {
      id: senderUser.id,
      name: senderUser.name,
      phone: senderUser.phone,
      login: senderUser.login,
      email: senderEmail,
      avatarUrl: senderUser.avatarUrl ?? null,
      isOnline: senderPresence?.isOnline ?? false,
      lastSeenAt: senderPresence?.lastSeenAt ?? null,
      kind: senderUser.kind,
      status: senderUser.status,
      displayName: display,
    } : null;

    const roleLabelMap: Record<string, string> = {
      RECEPTION: 'Resepshn',
      DIRECTOR: 'Direktor',
      ACCOUNTANT: 'Hisobchi',
    };

    const assignedUser = assignedToId ? userMap.get(assignedToId) : null;
    const assignedMem = assignedUser
      ? (sanatoriumStaffMembers.find(m => m.userId === assignedUser.id && (!t.sanatoriumId || m.sanatoriumId === t.sanatoriumId))
        ?? sanatoriumStaffMembers.find(m => m.userId === assignedUser.id))
      : null;
    const assignedStaff = assignedUser ? {
      id: assignedUser.id,
      publicId: (assignedUser as any).publicId ?? null,
      name: assignedUser.name,
      avatarUrl: assignedUser.avatarUrl ?? null,
      role: assignedMem?.role ?? null,
      roleLabel: assignedMem?.role ? (roleLabelMap[assignedMem.role] ?? assignedMem.role) : 'Sanatoriya xodimi',
      sanatoriumId: t.sanatoriumId ?? assignedMem?.sanatoriumId ?? null,
      sanatoriumName: sanatorium?.name ?? null,
      isOnline: onlineMap.get(assignedUser.id)?.isOnline ?? false,
    } : null;

    let peer: any = !isSuperAdmin ? {
      id: superadminUser?.id ?? null,
      name: 'Superadmin',
      kind: 'SUPERADMIN',
      avatarUrl: superadminUser?.avatarUrl ?? null,
      isOnline: superadminUser ? (onlineMap.get(superadminUser.id)?.isOnline ?? false) : false,
    } : null;

    if (!isSuperAdmin && actor.kind === 'CUSTOMER') {
      if (assignedStaff) {
        peer = {
          id: assignedStaff.id,
          name: assignedStaff.name,
          kind: 'STAFF',
          role: assignedStaff.role,
          roleLabel: assignedStaff.roleLabel,
          sanatoriumId: assignedStaff.sanatoriumId,
          sanatoriumName: assignedStaff.sanatoriumName,
          avatarUrl: assignedStaff.avatarUrl,
          isOnline: assignedStaff.isOnline,
        };
      } else if (t.sanatoriumId) {
        const staffReply = [...messages].reverse().find(m => m.userId !== actor.id && userMap.get(m.userId)?.kind === 'STAFF');
        const fallbackMember = sanatoriumStaffMembers.find(m => m.role === 'RECEPTION') ?? sanatoriumStaffMembers[0];
        const staffUser = staffReply ? userMap.get(staffReply.userId) : (fallbackMember ? userMap.get(fallbackMember.userId) : null);
        const sanName = sanatorium?.name ?? 'Sanatoriya';
        peer = {
          id: staffUser?.id ?? null,
          name: staffUser?.name ?? sanName,
          kind: 'STAFF',
          sanatoriumId: t.sanatoriumId,
          sanatoriumName: sanName,
          avatarUrl: staffUser?.avatarUrl ?? null,
          isOnline: staffUser ? (onlineMap.get(staffUser.id)?.isOnline ?? false) : false,
        };
      }
    }

    return {
      ...t,
      assignedToUserId: assignedToId,
      assignedAt: (t as any).assignedAt ?? null,
      assignedStaff,
      sender,
      senderDisplay: display,
      peer,
      sanatoriumName: sanatorium?.name ?? null,
      booking,
      messages: messages.map(m => {
        const u = userMap.get(m.userId);
        const isSender = m.userId === t.userId;
        const uEmail = u?.email ?? (u?.login?.includes('@') ? u.login : (isSender ? senderEmail : null));
        const uPhone = u?.phone ?? (isSender ? sender?.phone : null);
        const uLogin = u?.login ?? (isSender ? sender?.login : null);
        const uRealName = u?.name && u.name !== 'Mijoz' && u.name !== 'User' ? u.name : null;
        const memberRole = u?.kind === 'STAFF' ? sanatoriumStaffMembers.find(sm => sm.userId === u.id)?.role : undefined;
        const roleSuffix = isSuperAdmin && memberRole ? ` (${roleLabelMap[memberRole] ?? memberRole})` : '';
        const msgDisplay = u?.kind === 'SUPERADMIN' && !isSuperAdmin
          ? 'Superadmin'
          : ((uRealName ? `${uRealName}${roleSuffix}` : null) || uPhone || uEmail || uLogin || (u?.name !== 'Mijoz' && u?.name !== 'User' ? u?.name : null) || (isSender ? (sender?.name !== 'Mijoz' && sender?.name !== 'User' ? sender?.name : null) || sender?.phone || senderEmail || sender?.login || 'Mobil mijoz' : 'Xodim'));
        return {
          ...m,
          isMe: m.userId === actor.id,
          userName: msgDisplay,
          rawName: u?.name ?? (isSender ? (sender?.name || 'Mijoz') : 'Xodim'),
          userPhone: uPhone ?? null,
          userLogin: uLogin ?? null,
          userEmail: uEmail ?? null,
          userAvatarUrl: u?.avatarUrl ?? null,
          userIsOnline: onlineMap.get(m.userId)?.isOnline ?? false,
          userKind: u?.kind ?? (isSender ? 'CUSTOMER' : 'STAFF'),
          isEdited: m.isEdited ?? false,
          isDeleted: m.deletedForUser ?? false,
          imageUrl: m.imageUrl ?? null,
        };
      })
    };
  }
  async ticketReply(actor:Actor,id:string,body:unknown,key?:string){
    const i=parse(z.object({
      text:z.string().max(5000).default(''),
      imageUrl:z.string().max(10_000_000).nullish(),
      close:z.boolean().default(false)
    }).strict(),body);
    if(!i.text.trim() && !i.imageUrl) fail('VALIDATION_ERROR','Xabar matni yoki rasm kiritilishi shart',422);
    const t=await this.ticketGet(actor,id);
    const assignedToId = (t as any).assignedToUserId ?? null;
    if(i.close&&actor.kind!=='SUPERADMIN'&&!(actor.kind==='STAFF'&&(assignedToId===actor.id||(t.sanatoriumId&&(tenantIds(actor,'support.read')??[]).includes(t.sanatoriumId)))))fail('PERMISSION_DENIED','Murojaatni support yopadi',403);
    const defaultPlaceholder = i.imageUrl?.startsWith('data:video/')
      ? '🎬 Video'
      : (i.imageUrl?.startsWith('data:image/') ? '📷 Rasm' : (i.imageUrl ? '📎 Fayl' : ''));
    const msgText = i.text.trim() || defaultPlaceholder;
    let createdInThisCall = false;
    const run=async(tx:Tx)=>{
      const m=await tx.supportMessage.create({
        data:{
          ticketId:id,
          userId:actor.id,
          text:msgText,
          imageUrl:i.imageUrl??null
        }
      });
      if(i.close)await tx.supportTicket.update({where:{id},data:{status:'CLOSED'}});
      const admins=await tx.user.findMany({where:{kind:'SUPERADMIN',status:'ACTIVE'},select:{id:true}});
      const staffRecipients = assignedToId
        ? [{ userId: assignedToId }]
        : (t.sanatoriumId && tx.membership?.findMany
            ? await tx.membership.findMany({
                where:{sanatoriumId:t.sanatoriumId,status:'ACTIVE',role:{in:['RECEPTION','DIRECTOR']}},
                select:{userId:true}
              })
            : []);
      const participantIds = (t.messages ?? []).map((msg: any) => msg.userId).filter(Boolean);
      const recipientIds = [...new Set([
        ...(t.userId !== actor.id ? [t.userId] : []),
        ...participantIds.filter((uid: string) => uid !== actor.id),
        ...staffRecipients.map(s => s.userId).filter(uid => uid !== actor.id),
        ...(actor.kind === 'SUPERADMIN' ? [] : admins.map(a => a.id)),
      ])];
      await emit(tx,'support.replied',{
        recipient_ids:recipientIds,
        ticket_id:id,
        title:t.title,
        text:msgText,
        sanatorium_id:t.sanatoriumId??null
      });
      createdInThisCall = true;
      return m;
    };
    const msg = await (key?this.db.idempotent(actor.id,'support.reply',key,{id,...i},run):this.db.atomic(run));
    if (createdInThisCall && actor.kind !== 'CUSTOMER' && t.userId !== actor.id) {
      const allowReplyEmail = this.notificationRules
        ? await this.notificationRules.isChannelEnabled('support.replied', 'EMAIL')
        : true;
      if (allowReplyEmail) {
        await this.notifyUserSupportReply({
          id: msg.id,
          email: t.sender?.email ?? t.sender?.login,
          recipientName: t.sender?.name,
          ticketTitle: t.title,
          messageText: msgText,
          hasAttachment: Boolean(i.imageUrl),
        });
      }
    }
    return msg;
  }
  async ticketMessageEdit(actor:Actor,ticketId:string,messageId:string,body:unknown){
    parse(uuid,ticketId);
    parse(uuid,messageId);
    const i=parse(z.object({text:z.string().min(1).max(5000)}).strict(),body);
    await this.ticketGet(actor,ticketId);
    const msg=await this.db.supportMessage.findUnique({where:{id:messageId}});
    if(!msg||msg.ticketId!==ticketId)fail('NOT_FOUND','Xabar topilmadi',404);
    if(msg.userId!==actor.id&&actor.kind!=='SUPERADMIN')fail('PERMISSION_DENIED','Faqat o‘zingiz yozgan xabarni tahrirlashingiz mumkin',403);
    if(msg.deletedForUser)fail('CANNOT_EDIT_DELETED','O‘chirilgan xabarni tahrirlab bo‘lmaydi',400);
    const updated=await this.db.supportMessage.update({where:{id:messageId},data:{text:i.text,isEdited:true}});
    return {id:updated.id,text:updated.text,isEdited:true,imageUrl:updated.imageUrl,createdAt:updated.createdAt};
  }
  async ticketMessageDelete(actor:Actor,ticketId:string,messageId:string){
    parse(uuid,ticketId);
    parse(uuid,messageId);
    await this.ticketGet(actor,ticketId);
    const msg=await this.db.supportMessage.findUnique({where:{id:messageId}});
    if(!msg||msg.ticketId!==ticketId)fail('NOT_FOUND','Xabar topilmadi',404);
    if(msg.userId!==actor.id&&actor.kind!=='SUPERADMIN')fail('PERMISSION_DENIED','Faqat o‘zingiz yozgan xabarni o‘chirishingiz mumkin',403);
    if(actor.kind==='SUPERADMIN'){
      await this.db.supportMessage.delete({where:{id:messageId}});
      return {success:true,messageId,deleted:true};
    }
    // Foydalanuvchi/xodim xabarni o‘chirsa, bu foydalanuvchilar uchun yashiriladi (deletedForUser=true),
    // ammo superadmin uchun audit va dalil sifatida o‘chmasdan saqlanib qoladi.
    await this.db.supportMessage.update({where:{id:messageId},data:{deletedForUser:true}});
    return {success:true,messageId,deleted:false};
  }
  async ticketImageUpload(actor:Actor,body:unknown){
    const i=parse(z.object({base64:z.string().min(10).max(15_000_000),mime:z.string().max(100)}).strict(),body);
    return {url:`data:${i.mime};base64,${i.base64}`};
  }
  async notifications(actor:Actor, appBuildHeader?: string){
    const rawDeliveries = await this.db.notificationDelivery.findMany({where:{userId:actor.id,channel:'IN_APP'},take:100,orderBy:{id:'desc'}});
    const existingMsgNotifMap = new Map<string, any>();
    for (const d of rawDeliveries) {
      const p = (d.payload ?? {}) as Record<string, any>;
      if (typeof p.message_id === 'string' && !existingMsgNotifMap.has(p.message_id)) {
        existingMsgNotifMap.set(p.message_id, d);
      }
    }
    const rawRows: any[] = [...rawDeliveries];
    const allowMessageInApp = this.notificationRules
      ? await this.notificationRules.isChannelEnabled('message.created', 'IN_APP')
      : true;
    if (allowMessageInApp && this.db.messageRecipient?.findMany && this.db.message?.findMany) {
      const msgReceipts = await this.db.messageRecipient.findMany({
        where: { userId: actor.id },
        take: 50,
        orderBy: { id: 'desc' },
      });
      const missingMsgIds: string[] = [];
      for (const mr of msgReceipts) {
        const existing = existingMsgNotifMap.get(mr.messageId);
        if (existing) {
          if (!existing.readAt && mr.readAt) existing.readAt = mr.readAt;
        } else {
          missingMsgIds.push(mr.messageId);
        }
      }
      if (missingMsgIds.length) {
        const missingMsgs = await this.db.message.findMany({
          where: { id: { in: missingMsgIds } },
        });
        const mMap = new Map(missingMsgs.map(m => [m.id, m]));
        for (const mr of msgReceipts) {
          if (existingMsgNotifMap.has(mr.messageId)) continue;
          const m = mMap.get(mr.messageId);
          if (!m) continue;
          rawRows.push({
            id: mr.id,
            eventId: m.id,
            userId: actor.id,
            channel: 'IN_APP',
            status: 'SENT',
            readAt: mr.readAt ?? null,
            sentAt: m.createdAt,
            createdAt: m.createdAt,
            payload: {
              topic: 'message.created',
              message_id: m.id,
              title: m.title,
              body: m.body,
              kind: m.kind,
            },
          });
        }
      }
    }
    const clientBuild = typeof appBuildHeader === 'string' && /^\d{1,9}$/.test(appBuildHeader.trim()) ? Number(appBuildHeader.trim()) : null;
    const rows = clientBuild && clientBuild > 0
      ? rawRows.filter(r => {
          const p = (r.payload ?? {}) as Record<string, any>;
          if (p.topic !== 'app.update') return true;
          const targetBuild = Number(p.target_build ?? p.build_number ?? 0);
          return !Number.isFinite(targetBuild) || targetBuild > clientBuild;
        })
      : rawRows;
    if (!rows.length) return [];

    const bookingIds = new Set<string>();
    const messageIds = new Set<string>();
    const ticketIds = new Set<string>();
    const sanatoriumIds = new Set<string>();
    const revisionIds = new Set<string>();
    const membershipIds = new Set<string>();

    for (const r of rows) {
      const p = (r.payload ?? {}) as Record<string, any>;
      if (typeof p.booking_id === 'string') bookingIds.add(p.booking_id);
      if (typeof p.message_id === 'string') messageIds.add(p.message_id);
      if (typeof p.ticket_id === 'string') ticketIds.add(p.ticket_id);
      if (typeof p.sanatorium_id === 'string') sanatoriumIds.add(p.sanatorium_id);
      if (typeof p.revision_id === 'string') revisionIds.add(p.revision_id);
      if (typeof p.membership_id === 'string') membershipIds.add(p.membership_id);
    }

    const [bookings, messages, tickets, ticketMessages, revisions, memberships] = await Promise.all([
      bookingIds.size && this.db.booking?.findMany
        ? this.db.booking.findMany({
            where: { id: { in: [...bookingIds] } },
            select: { id: true, reference: true, sanatoriumId: true, checkIn: true, checkOut: true, amount: true, status: true, guest: true, source: true },
          })
        : [],
      messageIds.size && this.db.message?.findMany
        ? this.db.message.findMany({
            where: { id: { in: [...messageIds] } },
            select: { id: true, title: true, body: true, kind: true, senderId: true, createdAt: true },
          })
        : [],
      ticketIds.size && this.db.supportTicket?.findMany
        ? this.db.supportTicket.findMany({
            where: { id: { in: [...ticketIds] } },
            select: { id: true, title: true, status: true, sanatoriumId: true, userId: true },
          })
        : [],
      ticketIds.size && this.db.supportMessage?.findMany
        ? this.db.supportMessage.findMany({
            where: { ticketId: { in: [...ticketIds] } },
            orderBy: { createdAt: 'desc' },
            select: { id: true, ticketId: true, text: true, userId: true, createdAt: true },
          })
        : [],
      revisionIds.size && this.db.sanatoriumRevision?.findMany
        ? this.db.sanatoriumRevision.findMany({
            where: { id: { in: [...revisionIds] } },
            select: { id: true, sanatoriumId: true, status: true, reason: true },
          })
        : [],
      membershipIds.size && this.db.membership?.findMany
        ? this.db.membership.findMany({
            where: { id: { in: [...membershipIds] } },
            select: { id: true, userId: true, sanatoriumId: true, role: true, status: true },
          })
        : [],
    ]);

    for (const b of bookings) if (b.sanatoriumId) sanatoriumIds.add(b.sanatoriumId);
    for (const t of tickets) if (t.sanatoriumId) sanatoriumIds.add(t.sanatoriumId);
    for (const rev of revisions) if (rev.sanatoriumId) sanatoriumIds.add(rev.sanatoriumId);
    for (const m of memberships) if (m.sanatoriumId) sanatoriumIds.add(m.sanatoriumId);

    const sanatoriums = sanatoriumIds.size && this.db.sanatorium?.findMany
      ? await this.db.sanatorium.findMany({
          where: { id: { in: [...sanatoriumIds] } },
          select: { id: true, name: true },
        })
      : [];

    const bookingMap = new Map(bookings.map(b => [b.id, b]));
    const msgMap = new Map(messages.map(m => [m.id, m]));
    const ticketMap = new Map(tickets.map(t => [t.id, t]));
    const latestTicketMsgMap = new Map<string, { text: string; createdAt: Date }>();
    for (const tm of ticketMessages) {
      if (!latestTicketMsgMap.has(tm.ticketId)) latestTicketMsgMap.set(tm.ticketId, tm);
    }
    const revMap = new Map(revisions.map(r => [r.id, r]));
    const memMap = new Map(memberships.map(m => [m.id, m]));
    const sanMap = new Map(sanatoriums.map(s => [s.id, s.name]));

    const formatUzs = (tiyin: unknown): string => {
      if (tiyin === undefined || tiyin === null) return '';
      const num = Math.round(Number(tiyin) / 100);
      return Number.isFinite(num) ? `${num.toLocaleString('uz-UZ')} so‘m` : '';
    };
    const formatDateShort = (d: unknown): string => {
      if (!d) return '';
      const dt = d instanceof Date ? d : new Date(String(d));
      return Number.isNaN(dt.getTime()) ? String(d) : dt.toISOString().slice(0, 10);
    };

    const topicTitles: Record<string, string> = {
      'payment.succeeded': 'To‘lov muvaffaqiyatli amalga oshirildi va bron tasdiqlandi',
      'booking.created': 'Yangi bron tasdiqlandi',
      'booking.confirmed': 'Bron tasdiqlandi',
      'booking.checked_in': 'Mehmon sanatoriyaga joylashdi (Check-in)',
      'booking.checked_out': 'Yashash yakunlandi (Check-out)',
      'booking.cancelled': 'Bron bekor qilindi',
      'booking.no_show': 'Mehmon kelmadi (No-show)',
      'payment.exception': 'To‘lov bo‘yicha tekshiruv talab etiladi',
      'refund.requested': 'Pulni qaytarish (refund) so‘rovi yuborildi',
      'refund.succeeded': 'To‘lov mablag‘i qaytarildi (Refund)',
      'message.created': 'Yangi e’lon va xabar',
      'support.opened': 'Yordam xizmatida yangi murojaat ochildi',
      'support.replied': 'Murojaatingizga yangi javob keldi',
      'support.assigned': 'Sizga yordam murojaati biriktirildi',
      'sanatorium.submitted': 'Sanatoriya anketasi moderatsiyaga yuborildi',
      'sanatorium.moderated': 'Sanatoriya anketasi ko‘rib chiqildi',
      'staff.invited': 'Yangi xodim tasdiqlashni kutmoqda',
      'task.assigned': 'Sizga yangi vazifa biriktirildi',
      'survey.created': 'Yangi so‘rovnoma (anketa) yuborildi',
      'ad.requested': 'Yangi reklama arizasi kelib tushdi',
      'subscription.status_changed': 'Obuna holati o‘zgardi',
      'bank.change_requested': 'Bank rekvizitlarini yangilash so‘rovi',
      'partner.password_reset_requested': 'Hamkor parolni tiklashni so‘radi',
      'partner.password_reset_resolved': 'Hisobingiz paroli Superadmin tomonidan tiklandi',
      'partner.registration_submitted': 'Yangi sanatoriya hamkor arizasi kelib tushdi',
      'partner.registration_approved': 'Hamkor hisobingiz tasdiqlandi va ochildi',
      'auth.bruteforce_alert': 'Xavfsizlik ogohlantirishi: ko‘p martalik xato parol urinishi',
      'telegram.linked': 'Telegram bot hisobingizga ulandi',
      'app.update': 'Ilovaning yangi versiyasi mavjud',
    };

    return rows.map(r => {
      const p = ((r.payload ?? {}) as Record<string, any>);
      const topic = String(p.topic || 'notification');
      const b = typeof p.booking_id === 'string' ? bookingMap.get(p.booking_id) : undefined;
      const m = typeof p.message_id === 'string' ? msgMap.get(p.message_id) : undefined;
      const t = typeof p.ticket_id === 'string' ? ticketMap.get(p.ticket_id) : undefined;
      const tm = typeof p.ticket_id === 'string' ? latestTicketMsgMap.get(p.ticket_id) : undefined;
      const rev = typeof p.revision_id === 'string' ? revMap.get(p.revision_id) : undefined;
      const mem = typeof p.membership_id === 'string' ? memMap.get(p.membership_id) : undefined;

      const sanatoriumId = b?.sanatoriumId ?? t?.sanatoriumId ?? rev?.sanatoriumId ?? mem?.sanatoriumId ?? p.sanatorium_id;
      const sanatoriumName = (sanatoriumId ? sanMap.get(sanatoriumId) : undefined) ?? p.sanatorium_name ?? null;
      const guestObj = (b?.guest ?? {}) as Record<string, any>;
      const guestName = [guestObj.first_name, guestObj.last_name].filter(Boolean).join(' ').trim() || null;
      const guestPhone = guestObj.phone || null;

      let title = p.title || m?.title || t?.title || topicTitles[topic] || 'Tizim bildirishnomasi';
      if (topic === 'message.created' && m?.title) {
        title = m.kind === 'WARNING' ? `⚠️ Muhim e’lon: ${m.title}` : `📢 E’lon: ${m.title}`;
      } else if ((topic === 'support.opened' || topic === 'support.replied' || topic === 'support.assigned') && (p.title || t?.title)) {
        title = `${topic === 'support.opened' ? 'Yangi murojaat' : topic === 'support.assigned' ? 'Biriktirilgan murojaat' : 'Yangi xabar'}: ${p.title || t?.title}`;
      } else if ((topic === 'payment.succeeded' || topic.startsWith('booking.')) && b?.reference) {
        title = `${topicTitles[topic] || 'Bron xabarnomasi'} (#${b.reference})`;
      }

      const details: Array<{ label: string; value: string }> = [];
      if (sanatoriumName) details.push({ label: 'Sanatoriya', value: String(sanatoriumName) });
      if (b) {
        details.push({ label: 'Bron raqami', value: `#${b.reference}` });
        if (guestName) details.push({ label: 'Mehmon', value: guestName });
        if (guestPhone) details.push({ label: 'Telefon', value: String(guestPhone) });
        details.push({ label: 'Kelish va ketish', value: `${formatDateShort(b.checkIn)} — ${formatDateShort(b.checkOut)}` });
        const amountStr = formatUzs(b.amount);
        if (amountStr) details.push({ label: 'Summa', value: amountStr });
        details.push({ label: 'Bron holati', value: String(b.status) });
      }
      if (m) {
        details.push({ label: 'Xabar turi', value: m.kind === 'WARNING' ? 'Ogohlantirish / Muhim' : 'Axborot e’loni' });
        details.push({ label: 'Sarlavha', value: m.title });
      }
      if (t) {
        details.push({ label: 'Murojaat mavzusi', value: t.title });
        details.push({ label: 'Holati', value: t.status === 'OPEN' ? 'Ochiq' : 'Yopilgan' });
      }
      if (rev) {
        details.push({ label: 'Holati', value: String(rev.status) });
        if (rev.reason) details.push({ label: 'Izoh / Sabab', value: rev.reason });
      }
      if (mem) {
        details.push({ label: 'Lavozim', value: mem.role === 'RECEPTION' ? 'Resepshn' : mem.role === 'DIRECTOR' ? 'Direktor' : mem.role === 'ACCOUNTANT' ? 'Hisobchi' : mem.role });
      }
      if (p.attempted_login) details.push({ label: 'Login', value: `@${p.attempted_login}` });
      if (p.user_name) details.push({ label: 'Hisob egasi', value: String(p.user_name) });
      if (p.applicant_name) details.push({ label: 'Mas’ul shaxs', value: String(p.applicant_name) });
      if (p.username) details.push({ label: 'Username', value: `@${p.username}` });
      if (p.email) details.push({ label: 'Email', value: String(p.email) });
      if (p.region) details.push({ label: 'Hudud', value: String(p.region) });
      if (p.contact_phone || p.user_phone || p.phone) details.push({ label: 'Aloqa telefoni', value: String(p.contact_phone || p.user_phone || p.phone) });
      if (p.ip) details.push({ label: 'IP manzil', value: String(p.ip) });
      if (p.device) details.push({ label: 'Qurilma', value: String(p.device) });
      if (p.reason) details.push({ label: 'Sabab / Izoh', value: String(p.reason) });
      if (topic === 'app.update') {
        if (p.target_version || p.version) details.push({ label: 'Yangi versiya', value: `v${p.target_version || p.version}` });
        if (p.target_build || p.build_number) details.push({ label: 'Build raqami', value: String(p.target_build || p.build_number) });
      }

      let bodyText = p.body || m?.body || p.text || tm?.text || '';
      if (!bodyText) {
        if (b) {
          bodyText = `${sanatoriumName ? `${sanatoriumName} sanatoriyasida ` : ''}#${b.reference} raqamli bron (${formatDateShort(b.checkIn)} — ${formatDateShort(b.checkOut)})${formatUzs(b.amount) ? `, summasi: ${formatUzs(b.amount)}` : ''}.`;
        } else if (rev) {
          bodyText = `${sanatoriumName || 'Sanatoriya'} profili bo‘yicha anketa holati: ${rev.status}${rev.reason ? `. Sabab: ${rev.reason}` : ''}.`;
        } else if (p.note) {
          bodyText = String(p.note);
        } else {
          bodyText = topicTitles[topic] || 'Batafsil ma’lumot quyida keltirilgan.';
        }
      }

      const summary = bodyText.length > 140 ? `${bodyText.slice(0, 137)}...` : bodyText;

      return {
        ...r,
        payload: {
          ...p,
          title,
          summary,
          body: bodyText,
          sanatorium_name: sanatoriumName,
          booking_reference: b?.reference ?? null,
          details,
        },
      };
    });
  }
  async notificationReadAll(actor:Actor){
    const now=new Date();
    await this.db.notificationDelivery.updateMany({where:{userId:actor.id,channel:'IN_APP',readAt:null},data:{readAt:now}});
    if(this.db.messageRecipient?.updateMany){
      await this.db.messageRecipient.updateMany({where:{userId:actor.id,readAt:null},data:{readAt:now}});
    }
    return {success:true};
  }
  async notificationRead(actor:Actor,id:string){
    parse(uuid,id);
    const now=new Date();
    const existing = this.db.notificationDelivery?.findFirst
      ? await this.db.notificationDelivery.findFirst({where:{id,userId:actor.id}})
      : null;
    const r=await this.db.notificationDelivery.updateMany({where:{id,userId:actor.id},data:{readAt:now}});
    if(r.count){
      const msgId = ((existing?.payload ?? {}) as Record<string, any>).message_id;
      if(typeof msgId === 'string' && this.db.messageRecipient?.updateMany){
        await this.db.messageRecipient.updateMany({
          where:{messageId:msgId,userId:actor.id,readAt:null},
          data:{readAt:now},
        });
      }
      return {success:true};
    }
    if(this.db.messageRecipient?.updateMany){
      const mr=await this.db.messageRecipient.updateMany({
        where:{OR:[{id,userId:actor.id},{messageId:id,userId:actor.id}]},
        data:{readAt:now},
      });
      if(mr.count) return {success:true};
    }
    fail('NOT_FOUND','Bildirishnoma topilmadi',404);
  }
  async registerDeviceToken(actor: Actor, body: unknown) {
    const input = parse(
      z.object({
        token: z.string().trim().min(16).max(4096),
        platform: z.enum(['ANDROID', 'IOS', 'WEB']).default('ANDROID'),
        device_id: z.string().trim().min(1).max(128).optional(),
        device_label: z.string().trim().min(1).max(120).optional(),
        app_version: z.string().trim().min(1).max(40).optional(),
      }).strict(),
      body,
    );
    const now = new Date();
    return this.db.atomic(async tx => {
      await lock(tx, `push-token:${actor.id}`);
      const saved = await tx.devicePushToken.upsert({
        where: { token: input.token },
        create: {
          userId: actor.id,
          token: input.token,
          platform: input.platform,
          deviceId: input.device_id ?? null,
          deviceLabel: input.device_label ?? null,
          appVersion: input.app_version ?? null,
          active: true,
          lastSeenAt: now,
          invalidatedAt: null,
          lastError: null,
        },
        update: {
          userId: actor.id,
          platform: input.platform,
          ...(input.device_id !== undefined ? { deviceId: input.device_id } : {}),
          ...(input.device_label !== undefined ? { deviceLabel: input.device_label } : {}),
          ...(input.app_version !== undefined ? { appVersion: input.app_version } : {}),
          active: true,
          lastSeenAt: now,
          invalidatedAt: null,
          lastError: null,
        },
      });
      if (input.device_id) {
        await tx.devicePushToken.updateMany({
          where: {
            userId: actor.id,
            deviceId: input.device_id,
            token: { not: input.token },
            active: true,
          },
          data: {
            active: false,
            invalidatedAt: now,
            lastError: 'TOKEN_ROTATED',
          },
        });
      }
      const activeDevices = await tx.devicePushToken.count({
        where: { userId: actor.id, active: true },
      });
      return {
        id: saved.id,
        registered: true,
        platform: saved.platform,
        active_devices: activeDevices,
        fcm_configured: Boolean(this.fcm?.enabled),
      };
    });
  }
  async unregisterDeviceToken(actor: Actor, body: unknown) {
    const raw = body && typeof body === 'object' ? body : {};
    const input = parse(
      z.object({
        token: z.string().trim().min(16).max(4096).optional(),
        device_id: z.string().trim().min(1).max(128).optional(),
      }).strict().refine(v => Boolean(v.token || v.device_id), {
        message: 'token yoki device_id kiritilishi shart',
      }),
      raw,
    );
    const now = new Date();
    const conditions = [
      ...(input.token ? [{ token: input.token }] : []),
      ...(input.device_id ? [{ deviceId: input.device_id }] : []),
    ];
    const result = await this.db.devicePushToken.updateMany({
      where: {
        userId: actor.id,
        active: true,
        OR: conditions,
      },
      data: {
        active: false,
        invalidatedAt: now,
        lastError: 'USER_LOGOUT',
      },
    });
    return { success: true, detached: result.count };
  }
  async pushStatus(actor: Actor) {
    const devices = await this.db.devicePushToken.findMany({
      where: { userId: actor.id, active: true },
      orderBy: { lastSeenAt: 'desc' },
      take: 25,
    });
    return {
      fcm_configured: Boolean(this.fcm?.enabled),
      push_adapter: this.fcm?.adapterMode ?? 'local',
      active_devices: devices.length,
      devices: devices.map(d => ({
        id: d.id,
        platform: d.platform,
        device_id: d.deviceId,
        device_label: d.deviceLabel,
        app_version: d.appVersion,
        token_hint: maskPushToken(d.token),
        last_seen_at: d.lastSeenAt,
      })),
    };
  }
}
