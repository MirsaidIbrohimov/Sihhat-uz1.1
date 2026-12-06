import type {OpenAPIObject} from '@nestjs/swagger';
import {apiSchema} from '../auth/auth.controller';
import {staffInput,staffInvitationInput} from '../auth/staff.service';
import {quoteInput} from '../pricing/pricing.service';
import {holdInput,guestInput} from '../bookings/booking.service';
import {rateInput,roomTypeInput} from '../inventory/inventory.service';
import {draftInput,featuredInput,deleteSanatoriumInput} from '../sanatoriums/sanatorium.service';
import { aiInput } from '../ai/ai.service';
import { articleInput, articleUpdate } from '../catalog/home.service';
import { updateInput } from '../telegram/types';
import { adInput, adUpdateInput } from '../billing/ad-input';
import { notificationRuleBulkInput, notificationRuleResetInput, notificationRuleUpdateInput } from '../outbox/notification-rules.service';

const str={type:'string'},id={type:'string',format:'uuid'},integer={type:'integer'},boolean={type:'boolean'},timestamp={type:'string',format:'date-time'},date={type:'string',format:'date'},money={type:'string',pattern:'^(0|[1-9][0-9]*)$',description:'UZS, tiyin. Integer string.'};
const array=(items:any)=>({type:'array',items});
const obj=(properties:Record<string,any>,required:string[]=Object.keys(properties))=>({type:'object',properties,required,additionalProperties:false});
const reason={...str,minLength:3,maxLength:2000};
const versionReason=obj({version:{...integer,minimum:1},reason},['version']);
const requiredReason=obj({reason});
const ref=(name:string)=>({$ref:`#/components/schemas/${name}`});
const page=(items:any)=>obj({data:array(items),total:integer,page:integer,limit:integer,pages:integer});
const query=(name:string,schema:any,required=false)=>({name,in:'query',required,schema});
const pagination=[query('page',{...integer,minimum:1,default:1}),query('limit',{...integer,minimum:1,maximum:100,default:20})];
const pagedPaths=['/partner/sanatoriums','/superadmin/sanatoriums','/partner/staff','/superadmin/staff','/partner/bookings','/customer/bookings','/superadmin/bookings','/catalog/sanatoriums','/partner/payments','/superadmin/payments','/superadmin/audit','/partner/audit','/auth/login-history','/superadmin/auth-events','/partner/auth-events','/superadmin/partner-registrations','/superadmin/password-resets','/superadmin/refunds','/partner/payouts','/superadmin/payouts','/partner/invoices','/superadmin/invoices','/partner/reviews','/messages'];
const tenantFilteredPaths=['/partner/staff','/superadmin/staff','/partner/bookings','/customer/bookings','/superadmin/bookings','/partner/payments','/superadmin/payments','/partner/payouts','/superadmin/payouts','/partner/invoices','/superadmin/invoices','/partner/reviews','/superadmin/auth-events','/partner/auth-events','/superadmin/audit','/partner/audit'];
export function enrichOpenApi(document:OpenAPIObject){
  document.components??={};document.components.schemas??={};document.components.securitySchemes??={};
  document.components.securitySchemes.CSRF={type:'apiKey',in:'header',name:'X-CSRF-Token'};
  document.components.securitySchemes.refreshCookie={type:'apiKey',in:'cookie',name:'sihhat_refresh'};
  document.components.securitySchemes.PaymeAuth={type:'http',scheme:'basic',description:'Paycom: merchant key. Only provider calls this API.'};
  document.components.securitySchemes.TelegramWebhook={type:'apiKey',in:'header',name:'X-Telegram-Bot-Api-Secret-Token',description:'Server-only webhook secret; constant-time verification.'};
  document.components.securitySchemes.TezcheckWebhook={type:'apiKey',in:'header',name:'X-Checkout-Signature',description:'HMAC-SHA256 over timestamp.delivery_id.raw_body; timestamp and delivery headers required. Body event id is deduplicated.'};
  const schemas=document.components.schemas;
  Object.assign(schemas,{
    QuoteRequest:apiSchema(quoteInput),HoldRequest:apiSchema(holdInput),StaffRequest:apiSchema(staffInput),StaffInvitationRequest:apiSchema(staffInvitationInput),RatePlanRequest:apiSchema(rateInput),RoomTypeRequest:apiSchema(roomTypeInput),DraftRequest:apiSchema(draftInput),Guest:apiSchema(guestInput),
    ApiError:obj({code:str,message:str,details:{nullable:true},request_id:{type:'string',format:'uuid'}},['code','message','request_id']),
    Booking:obj({id,reference:str,sanatoriumId:id,userId:{...id,nullable:true},quoteId:id,status:{type:'string',enum:['HOLD','PAYMENT_PENDING','CONFIRMED','CHECKED_IN','CHECKED_OUT','CANCELLED','EXPIRED','NO_SHOW','PAYMENT_EXCEPTION']},source:str,checkIn:timestamp,checkOut:timestamp,amount:money,snapshot:{type:'object',additionalProperties:true},guest:{$ref:'#/components/schemas/Guest'},holdExpiresAt:{...timestamp,nullable:true},providerExpiresAt:{...timestamp,nullable:true},version:integer,createdAt:timestamp,updatedAt:timestamp}),
    Quote:obj({id,userId:id,sanatoriumId:id,amount:money,pricingVersion:integer,bodyHash:str,data:{type:'object',description:'request, items, daily breakdown, policy snapshots, subtotal_amount, total_amount, discount, nights',additionalProperties:true},expiresAt:timestamp,createdAt:timestamp}),
    Page:obj({data:array({type:'object',additionalProperties:true}),total:integer,page:integer,limit:integer,pages:integer}),
    Checkout:obj({order_id:id,amount:money,mode:{type:'string',enum:['local','payme','tezcheck']},checkout_url:{...str,nullable:true},expires_at:{...timestamp,nullable:true},capabilities:obj({full_refund:boolean,partial_refund:boolean,automatic_refund:boolean})}),
    PaymentStatus:obj({order_id:id,status:{...str,enum:['CREATED','PENDING','SUCCEEDED','CANCELLED']},amount:money}),
    TezcheckOverview:obj({configured:boolean,mode:str,authenticated:boolean,desk_count:integer,state:str,accepts_payments:boolean,currency:str,methods:array(obj({provider_code:str,name:str,min_amount_minor:integer,max_amount_minor:{...integer,nullable:true}},['provider_code','name','min_amount_minor'])),pending:integer,error_code:str,capabilities:obj({full_refund:boolean,partial_refund:boolean,automatic_refund:boolean})},['configured','mode']),
    AiUsageReport:obj({period:obj({from:date,to:date,timezone:str,to_exclusive:boolean}),requests:integer,input_tokens:integer,output_tokens:integer,unmetered_requests:integer,pricing_basis:str,pricing_model:{...str,nullable:true},currency:str,groups:array(obj({provider:str,model:str,outcome:str,requests:integer,input_tokens:integer,output_tokens:integer,estimated_cost_usd:{...str,nullable:true},token_usage_complete:boolean}))}),
    PublicUser:obj({id,publicId:{...integer,nullable:true},kind:{...str,enum:['SUPERADMIN','STAFF','CUSTOMER']},name:str,phone:{...str,nullable:true},login:{...str,nullable:true},email:{...str,nullable:true},avatarUrl:{...str,nullable:true},must_change_password:boolean}),
    WebSession:obj({user:ref('PublicUser'),expires_at:timestamp,csrf_token:str}),
    MobileSession:obj({user:ref('PublicUser'),access_token:str,refresh_token:str,csrf_token:str,expires_at:timestamp,refresh_expires_at:timestamp,session_id:id}),
    OtpChallenge:obj({challenge_id:id,expires_at:timestamp,resend_after:{...integer,description:'Seconds until another OTP may be requested.'}}),
    Actor:obj({id,publicId:{...integer,nullable:true},kind:{...str,enum:['SUPERADMIN','STAFF','CUSTOMER']},name:str,phone:{...str,nullable:true},email:{...str,nullable:true},login:{...str,nullable:true},avatarUrl:{...str,nullable:true},sessionId:id,idleTimeoutSeconds:{...integer,nullable:true,description:'Web idle limit: superadmin 7200, staff 14400 seconds. Mobile has no panel idle limit.'},lastActivityAt:timestamp,mustChangePassword:boolean,memberships:array(obj({id,sanatoriumId:id,role:str,status:str,permissions:array(str),version:integer})),csrf_token:{...str,nullable:true}}),
    PaymentOrder:obj({id,sanatoriumId:id,userId:id,bookingId:{...id,nullable:true},invoiceId:{...id,nullable:true},purpose:{...str,enum:['BOOKING','SUBSCRIPTION','AD']},amount:money,status:{...str,enum:['CREATED','SUCCEEDED','CANCELLED']},paidAt:{...timestamp,nullable:true},createdAt:timestamp}),
    RefundRequest:obj({id,bookingId:id,sanatoriumId:id,requestedBy:id,amount:money,status:{...str,enum:['REQUESTED','APPROVED','REJECTED','PROCESSING','SUCCEEDED']},reason:str,decisionReason:{...str,nullable:true},reserveAccount:str,createdAt:timestamp,completedAt:{...timestamp,nullable:true}}),
    BookingItem:obj({id,sanatoriumId:id,bookingId:id,roomId:id,roomTypeId:id,ratePlanId:id,adults:integer,childrenAges:array(integer),amount:money}),
    BookingEvent:obj({id,bookingId:id,actorId:{...id,nullable:true},status:str,reason:{...str,nullable:true},createdAt:timestamp}),
    OfflinePayment:obj({id,sanatoriumId:id,bookingId:id,amount:money,method:{...str,enum:['CASH','TERMINAL']},evidence:str,status:{...str,enum:['UNVERIFIED','VERIFIED','CORRECTED']},recordedBy:id,verifiedBy:{...id,nullable:true},correctionOf:{...id,nullable:true},createdAt:timestamp}),
    Success:obj({success:{...boolean,enum:[true]}}),
    TelegramLink:obj({id,expires_at:timestamp,url:{...str,format:'uri',description:'One-time Telegram linking URL. Never log or share it.'}}),
    TelegramConnection:obj({enabled:boolean,bot_username:str,account:{type:'object',nullable:true,properties:{telegram_user_id:str,display_name:str,username:{...str,nullable:true},connected_at:timestamp,blocked:boolean}},link:{type:'object',nullable:true,properties:{id,expires_at:timestamp,claimed:boolean,telegram_user_id:{...str,nullable:true},display_name:{...str,nullable:true},username:{...str,nullable:true}}}}),
    MobileAppVersion:obj({platform:{...str,enum:['android']},available:boolean,version:{...str,nullable:true},build_number:integer,tag:{...str,nullable:true},download_url:str,web_download_url:str,release_notes:{...str,nullable:true},published_at:{...timestamp,nullable:true},source:{...str,enum:['env','github-release-api','unavailable']},checked_at:timestamp,current_build:{...integer,nullable:true},update_available:boolean,title:str,message:str}),
  });
  const bookingSchema=schemas.Booking as any;
  schemas.BookingDetail=obj({...bookingSchema.properties,items:array(ref('BookingItem')),events:array(ref('BookingEvent')),payment:{...schemas.PaymentOrder,nullable:true},refund:{...schemas.RefundRequest,nullable:true},offline_payments:array(ref('OfflinePayment')),history_preserved:boolean,sanatorium_name:{...str,nullable:true}});
  schemas.BookingListItem=obj({...bookingSchema.properties,payment_status:{...str,nullable:true},history_preserved:boolean,sanatorium_name:{...str,nullable:true}});
  schemas.BookingPage=page(ref('BookingListItem'));
  schemas.PaymentPage=page(ref('PaymentOrder'));
  schemas.RefundPage=page(ref('RefundRequest'));
  schemas.PublicArticle=obj({id,title:str,summary:str,body:str,kind:{...str,enum:['NEWS','TIP']},published_at:{...timestamp,nullable:true}});
  schemas.HomeFeed=obj({generated_at:timestamp,sanatorium_count:integer,featured:array({type:'object',additionalProperties:true}),regions:array(str),news:array(ref('PublicArticle')),tips:array({type:'object',additionalProperties:true})});
  schemas.AiReply=obj({message:str,cards:array({type:'object',additionalProperties:true}),faq:array({type:'object',additionalProperties:true}),fallback:boolean,provider_status:{...str,enum:['catalog','consent_required','connected','unavailable','daily_limit']},provider_message_shared:boolean,actions:array(str),can_execute_financial_actions:{...boolean,enum:[false]}});
  const signedMoney={...str,pattern:'^-?(0|[1-9][0-9]*)$',description:'UZS, tiyin. Integer string.'};
  schemas.Report=obj({
    sanatorium:{...obj({id,name:str}),nullable:true},generated_at:timestamp,
    period:obj({from:date,to:{...date,description:'Exclusive end date in Asia/Tashkent.'},to_exclusive:{...boolean,enum:[true]},timezone:{...str,enum:['Asia/Tashkent']},booking_basis:{...str,enum:['CREATED','PAYMENT','SERVICE']},payment_basis:str,refund_basis:str,payout_basis:str,service_basis:str,offline_basis:str}),
    bookings:integer,booking_statuses:{type:'object',additionalProperties:integer},paid_bookings:array({type:'object',additionalProperties:true}),room_nights:integer,guest_nights:integer,sellable_room_nights:integer,occupancy:{type:'number'},
    gmv:signedMoney,refunds:signedMoney,net_online_receipts:signedMoney,verified_offline_receipts:signedMoney,offline_cash_receipts:signedMoney,offline_terminal_receipts:signedMoney,unverified_offline_receipts:signedMoney,paid_payouts:signedMoney,
    sanatorium_payable:signedMoney,refund_payable:signedMoney,payout_in_transit:signedMoney,receivable:signedMoney,deferred_service_revenue:signedMoney,platform_revenue:signedMoney,currency:{...str,enum:['UZS']},minor_unit:{...str,enum:['tiyin']},
  },['sanatorium','generated_at','period','bookings','booking_statuses','room_nights','guest_nights','sellable_room_nights','occupancy']);
  const bodies:Record<string,any>={
    '/superadmin/sanatoriums':obj({name:str}),'/superadmin/sanatoriums/{id}/featured':apiSchema(featuredInput),'/superadmin/sanatoriums/{id}/config':obj({version:integer,payment_ready:boolean,subscription_required:boolean},['version','payment_ready']),
    '/superadmin/sanatoriums/{id}/delete-code':obj({},[]),'/superadmin/sanatoriums/{id}/delete':apiSchema(deleteSanatoriumInput),'/superadmin/sanatoriums/{id}':apiSchema(deleteSanatoriumInput),
    '/superadmin/director-assignments':{$ref:'#/components/schemas/StaffRequest'},'/partner/staff-invitations':{$ref:'#/components/schemas/StaffInvitationRequest'},
    '/partner/staff/{id}/permissions':obj({version:integer,grants:array(str),denies:array(str),ceiling:array(str)},['version','grants','denies']),
    '/partner/sanatorium-revisions/{id}':{$ref:'#/components/schemas/DraftRequest'},'/partner/sanatorium-revisions/{id}/submit':obj({version:integer}),
    '/partner/sanatoriums/{id}/bank-revisions':obj({legal_name:str,account:str,mfo:str,stir:str}),
    '/partner/room-types':{$ref:'#/components/schemas/RoomTypeRequest'},'/partner/rooms':obj({sanatorium_id:id,room_type_id:id,code:str}),
    '/superadmin/refund-policies':obj({name:str,kind:{type:'string',enum:['FULL_BEFORE_CUTOFF','NON_REFUNDABLE']},cutoff_hours:integer}),
    '/partner/rate-plans':{$ref:'#/components/schemas/RatePlanRequest'},'/partner/rate-plans/{id}':obj({version:integer,base_amount:money,active:boolean},['version','base_amount']),
    '/partner/daily-rates':obj({sanatorium_id:id,rate_plan_id:id,dates:array(obj({date,amount:money,closed:boolean},['date','amount']))}),
    '/partner/discounts':obj({sanatorium_id:id,name:str,kind:{type:'string',enum:['PERCENT','FIXED']},value:money,min_amount:money,max_amount:money,starts_at:timestamp,ends_at:timestamp},['sanatorium_id','name','kind','value','starts_at','ends_at']),
    '/partner/inventory-blocks':obj({sanatorium_id:id,room_id:id,check_in:date,check_out:date,reason:str}),'/partner/inventory-blocks/{id}/release':requiredReason,
    '/partner/media':obj({sanatorium_id:id,revision_id:id,visibility:{type:'string',enum:['PUBLIC','PRIVATE']},mime:{type:'string',enum:['image/png','image/jpeg','image/webp','image/gif','application/pdf']},base64:{type:'string',format:'byte',maxLength:12000000}},['sanatorium_id','visibility','mime','base64']),
    '/customer/quotes':{$ref:'#/components/schemas/QuoteRequest'},'/partner/quotes':{$ref:'#/components/schemas/QuoteRequest'},'/customer/bookings/hold':{$ref:'#/components/schemas/HoldRequest'},
    '/partner/bookings/manual':obj({quote:{$ref:'#/components/schemas/QuoteRequest'},guest:{$ref:'#/components/schemas/Guest'},source:{type:'string',enum:['PHONE','WALK_IN','PARTNER_MANUAL']},accepted_policy_versions:array(id),guaranteed:{type:'boolean',enum:[true]},quoted_amount:money},['quote','guest','source','accepted_policy_versions','guaranteed']),
    '/partner/bookings/{id}/move-room':obj({item_id:id,room_id:id,version:integer,reason:str}),
    '/partner/offline-payments':obj({booking_id:id,amount:money,method:{type:'string',enum:['CASH','TERMINAL']},evidence:str,correction_of:id},['booking_id','amount','method','evidence']),
    '/superadmin/payouts':obj({sanatorium_id:id,booking_ids:array(id)}),'/superadmin/payouts/{id}/verify-bank-result':obj({bank_reference:str,evidence_asset_id:id,verified:{type:'boolean',enum:[true]}}),
    '/superadmin/subscription-plans':obj({name:str,amount:money,period_days:integer,grace_days:integer,features:array(str)}),
    '/superadmin/subscriptions':obj({sanatorium_id:id,plan_id:id,trial_days:integer},['sanatorium_id','plan_id']),
    '/partner/ad-campaigns':apiSchema(adInput),
    '/superadmin/ad-campaigns/{id}':apiSchema(adUpdateInput),
    '/partner/ad-campaigns/{id}/archive':obj({version:integer},[]),
    '/superadmin/ad-campaigns/{id}/approve':obj({reason:str,version:integer},[]),'/superadmin/ad-campaigns/{id}/reject':obj({reason,version:integer},['reason']),
    '/messages':obj({title:str,body:str,kind:{type:'string',enum:['MESSAGE','WARNING']},asset_ids:array(id),recipient_ids:array(id)},['title','body','recipient_ids']),
    '/messages/{id}/receipt':obj({accepted:boolean},[]),'/messages/{id}/verify-delivery':obj({},[]),'/superadmin/announcements':obj({target:{type:'string',enum:['ALL','CUSTOMERS','PARTNERS']},sanatorium_ids:array(id),roles:array({type:'string',enum:['DIRECTOR','RECEPTION','ACCOUNTANT']}),recipient_ids:array(id),title:str,body:str,kind:{type:'string',enum:['MESSAGE','WARNING']},asset_ids:array(id)},['title','body','kind']),
    '/reviews':obj({booking_id:id,rating:{type:'integer',minimum:1,maximum:5},text:str}),'/partner/reviews/{id}/reply':obj({reply:str}),'/superadmin/reviews/{id}/moderate':obj({status:{type:'string',enum:['PUBLISHED','HIDDEN']},reason:str}),
    '/support/tickets':obj({title:str,text:str,booking_id:id,sanatorium_id:id,target_user_id:id,target_role:{type:'string',enum:['RECEPTION','DIRECTOR','ACCOUNTANT']},imageUrl:str},['title']),'/support/tickets/{id}/assign':obj({assigned_to_user_id:{...id,nullable:true},sanatorium_id:{...id,nullable:true},note:str},[]),'/support/tickets/{id}/messages':obj({text:str,close:boolean,imageUrl:str},[]),
    '/customer/favorites/{id}':obj({saved:boolean}),'/catalog/ads/{id}/events':obj({kind:{type:'string',enum:['IMPRESSION','CLICK']}}),
    '/ai/messages':apiSchema(aiInput),
    '/superadmin/articles':apiSchema(articleInput),'/superadmin/articles/{id}':apiSchema(articleUpdate),
    '/superadmin/catalog/entries':obj({kind:{type:'string',enum:['REGION','AMENITY','SERVICE']},name:str,code:str}),
    '/auth/customer/phone-change/request':obj({new_phone:str}),'/auth/customer/phone-change/confirm':obj({old_challenge_id:id,new_challenge_id:id,old_code:str,new_code:str}),
    '/auth/partner-forgot-password':obj({login:str,phone:str,note:str},['login']),
    '/auth/profile':obj({name:str,phone:str,login:str,email:{...str,nullable:true},avatarUrl:{...str,nullable:true}},[]),'/auth/refresh':obj({refresh_token:str},[]),'/auth/heartbeat':obj({}),'/auth/logout':obj({push_token:str,device_id:str},[]),
    '/notifications/device-token':obj({token:str,platform:{type:'string',enum:['ANDROID','IOS','WEB']},device_id:str,device_label:str,app_version:str},['token']),
    '/notifications/device-token/unregister':obj({token:str,device_id:str},[]),
    '/superadmin/customers/{id}':obj({name:str,phone:{...str,nullable:true},login:{...str,nullable:true},email:{...str,nullable:true},avatarUrl:{...str,nullable:true},remove_avatar:boolean},[]),
    '/superadmin/customers/{id}/revoke-sessions':obj({},[]),
    '/superadmin/staff/{id}':obj({name:str,phone:{...str,nullable:true},login:str,email:{...str,nullable:true},new_password:str,avatarUrl:{...str,nullable:true},remove_avatar:boolean,role:{type:'string',enum:['DIRECTOR','RECEPTION','ACCOUNTANT']},status:{type:'string',enum:['ACTIVE','BLOCKED','PENDING_APPROVAL']}},[]),
    '/superadmin/staff/{id}/revoke-sessions':obj({},[]),
    '/superadmin/reconciliation/imports':obj({kind:{type:'string',enum:['PROVIDER','BANK']},evidence_asset_id:id,rows:array(obj({provider:{...str,enum:['PAYME','TEZCHECK'],default:'PAYME'},provider_id:str,order_id:id,amount:money,state:integer,bank_reference:str,fee:money},['provider_id','order_id','amount','state']))},['kind','rows']),
    '/payments/tezcheck':{type:'object',properties:{id:str,type:str,schema_version:{...integer,enum:[1]},data:{type:'object',properties:{bill_id:str,external_reference:{...str,nullable:true}},required:['bill_id','external_reference'],additionalProperties:true}},required:['id','type','schema_version','data'],additionalProperties:true},
    '/payments/payme':obj({jsonrpc:{type:'string',enum:['2.0']},id:{oneOf:[str,{type:'number'}]},method:{type:'string',enum:['CheckPerformTransaction','CreateTransaction','PerformTransaction','CancelTransaction','CheckTransaction','GetStatement','SetFiscalData']},params:{type:'object',additionalProperties:true}},['method','params']),
    '/telegram/link':obj({}),'/telegram/disconnect':obj({}),'/telegram/link/{id}/confirm':obj({telegram_user_id:{...str,pattern:'^[1-9][0-9]{0,19}$'}}),'/telegram/webhook':apiSchema(updateInput),
    '/superadmin/app-version/announce':obj({},[]),
    '/superadmin/notification-rules':apiSchema(notificationRuleUpdateInput),
    '/superadmin/notification-rules/bulk':apiSchema(notificationRuleBulkInput),
    '/superadmin/notification-rules/reset':apiSchema(notificationRuleResetInput),
  };
  for(const[path,item]of Object.entries(document.paths))for(const method of ['get','post','patch','put','delete'] as const){const operation=(item as any)[method];if(!operation)continue;
    const isPublic=path.startsWith('/health/')||path.startsWith('/catalog/')||['/mobile/app-version','/auth/staff/login','/auth/partner-forgot-password','/auth/partner-register','/auth/partner-register/availability','/auth/customer/otp/request','/auth/customer/otp/verify','/telegram/webhook','/payments/tezcheck'].includes(path);
    const customerOnly=path.startsWith('/customer/')||path.startsWith('/auth/customer/phone')||['/ai/messages','/reviews'].includes(path);
    const staffOnly=path.startsWith('/partner/')||path.startsWith('/superadmin/')||(path==='/support/tickets/{id}/assign')||(path==='/auth/quick-lookup')||(path.startsWith('/telegram/')&&path!=='/telegram/webhook')||(method==='post'&&['/messages','/messages/{id}/verify-delivery'].includes(path))||(method==='delete'&&path==='/messages/{id}');
    const webSecurity={cookie:[],...(method==='get'?{}:{CSRF:[]})};
    operation.security=path==='/payments/tezcheck'?[{TezcheckWebhook:[]}]:path==='/telegram/webhook'?[{TelegramWebhook:[]}]:path==='/payments/payme'?[{PaymeAuth:[]}]:isPublic?[]:customerOnly?[{bearer:[]}]:staffOnly?[webSecurity]:[webSecurity,{bearer:[]}];
    operation['x-roles']=isPublic||path==='/payments/payme'?[]:(path.startsWith('/superadmin/')||path==='/support/tickets/{id}/assign')?['SUPERADMIN']:customerOnly?['CUSTOMER']:staffOnly?['STAFF','SUPERADMIN']:['SUPERADMIN','STAFF','CUSTOMER'];
    // tsx does not emit the same parameter reflection metadata as tsc.
    // Route templates and explicit contracts produce the same document in both.
    const parameterKey=(p:any)=>`${p.in}:${p.in==='header'?p.name.toLowerCase():p.name}`;
    const pathParameters=[...path.matchAll(/\{([^}]+)\}/g)].map(([,name])=>({name,in:'path',required:true,schema:id}));
    operation.parameters=[...pathParameters,...(operation.parameters??[]).filter((p:any)=>p.in!=='path'&&!(p.in==='header'&&(['authorization','idempotency-key'].includes(p.name.toLowerCase())||(path==='/payments/tezcheck'&&['x-checkout-timestamp','x-checkout-delivery','x-checkout-signature'].includes(p.name.toLowerCase())))))];
    const addParameters=(parameters:any[])=>{const current=new Map((operation.parameters??[]).map((p:any)=>[parameterKey(p),p]));for(const p of parameters)current.set(parameterKey(p),p);operation.parameters=[...current.values()];};
    if(path==='/payments/tezcheck')addParameters(['X-Checkout-Timestamp','X-Checkout-Delivery','X-Checkout-Signature'].map(name=>({name,in:'header',required:true,schema:str})));
    if(path==='/superadmin/ai/usage')addParameters([query('from',date,true),query('to',date,true)]);
    if(method==='get'){
      if(path==='/superadmin/articles')addParameters(pagination);
      if(path==='/messages')addParameters([query('box',{...str,enum:['inbox','sent'],default:'inbox'})]);
      if(pagedPaths.includes(path))addParameters(pagination);
      if(tenantFilteredPaths.includes(path))addParameters([query('sanatorium_id',id)]);
      if(['/partner/bookings','/customer/bookings','/superadmin/bookings'].includes(path))addParameters([query('status',{...str,maxLength:30})]);
      if(path==='/catalog/sanatoriums')addParameters([query('q',{...str,maxLength:100}),query('region',{...str,maxLength:80}),query('amenity',{...str,maxLength:80}),query('max_price',money),query('sort',{...str,enum:['NAME','PRICE'],default:'NAME'})]);
      if(path==='/catalog/compare')addParameters([query('ids',{...str,pattern:'^[0-9a-fA-F-]{36}(,[0-9a-fA-F-]{36}){0,2}$',description:'One to three comma-separated sanatorium UUIDs.'},true)]);
      if(path==='/partner/staff/login-availability')addParameters([query('login',{...str,maxLength:128}),query('email',{...str,maxLength:128}),query('exclude_user_id',id)]);
      if(path==='/auth/partner-register/availability')addParameters([query('username',{...str,maxLength:128}),query('email',{...str,maxLength:128})]);
      if(path==='/superadmin/partner-registrations')addParameters([query('status',{...str,enum:['PENDING','APPROVED','REJECTED']}),query('q',{...str,maxLength:120})]);
      if(path==='/superadmin/password-resets')addParameters([query('status',{...str,enum:['PENDING','RESOLVED','REJECTED']}),query('q',{...str,maxLength:120})]);
      if(path==='/auth/login-history')addParameters([query('event_type',{...str,enum:['LOGIN','LOGOUT','SESSION_REVOKED','SESSION_EXPIRED']})]);
      if(path==='/auth/quick-lookup')addParameters([query('q',{...str,minLength:1,maxLength:120},true),query('sanatorium_id',id),query('limit',{...integer,minimum:1,maximum:20,default:10})]);
      if(['/superadmin/audit','/partner/audit'].includes(path))addParameters([query('action',{...str,maxLength:100}),query('q',{...str,maxLength:120}),query('from',date),query('to',date)]);
      if(['/superadmin/auth-events','/partner/auth-events'].includes(path))addParameters([query('user_id',id),query('event_type',{...str,enum:['LOGIN','LOGOUT','SESSION_REVOKED','SESSION_EXPIRED']}),query('user_kind',{...str,enum:['SUPERADMIN','STAFF','CUSTOMER']}),query('q',{...str,maxLength:120}),query('from',date),query('to',date)]);
      if(['/partner/reports','/superadmin/reports','/partner/reports/export','/partner/reports/export.xlsx'].includes(path))addParameters([query('sanatorium_id',id),query('from',date,true),query('to',date,true),query('booking_basis',{...str,enum:['CREATED','PAYMENT','SERVICE'],default:'SERVICE'}),query('financial',{...str,enum:['true','false'],default:'false'})]);
    }
    if(path==='/auth/refresh'){
      operation.security=[{refreshCookie:[],CSRF:[]},{}];
      operation.description='WEB: sihhat_refresh cookie, X-CSRF-Token and allowed Origin; body may be empty. MOBILE: refresh_token body; no cookie. The result matches the session channel.';
      addParameters([{name:'Origin',in:'header',required:false,schema:str,description:'Required for WEB refresh and other cookie-authenticated mutations.'}]);
    }else if(!isPublic&&method!=='get'&&operation.security.some((s:any)=>s.cookie))addParameters([{name:'Origin',in:'header',required:staffOnly,schema:str,description:'Allowed WEB origin; required with cookie authentication.'}]);
    if(path==='/media/{id}'){
      operation.security=[{}, {cookie:[]}, {bearer:[]}];
      operation.description='Published public photos require no session. Other files require an authorized sanatorium staff session or an explicit message recipient session. Optional ?w= returns an optimized WebP thumbnail. S3 storage returns a short-lived redirect.';
      operation['x-roles']=[];
      addParameters([query('w',{...integer,minimum:64,maximum:2400})]);
    }
    if(method!=='get'){
      let schema=method==='delete'&&path==='/notifications/device-token'?obj({token:str,device_id:str},[]):bodies[path];if(!schema&&(/staff-approvals|moderation|check-in|check-out|no-show/.test(path)))schema=versionReason;
      if(!schema&&(/refund-request/.test(path)))schema=obj({reason:str,force:boolean},['reason']);
      if(!schema&&(/\/cancel$|\/refunds\/.*\/(approve|reject)$|\/payouts\/.*\/fail$/.test(path)))schema=requiredReason;
      if(!schema&&(/\/sanatoriums\/.*\/(pause|archive|reopen)$|\/staff\/.*\/block$/.test(path)))schema=obj({version:{...integer,minimum:1},reason});
      if(/\/no-show$|\/moderation\/.*\/request-changes$|\/staff-approvals\/.*\/reject$/.test(path))schema=obj({version:{...integer,minimum:1},reason});
      if(schema)operation.requestBody={required:!['/auth/refresh','/auth/logout'].includes(path),content:{'application/json':{schema}}};
      else if(!operation.requestBody)delete operation.requestBody;
      if(/\/hold$|\/checkout$|local-confirm|\/manual$|refund-request|\/payouts$|offline-payments$|\/subscriptions$|\/subscriptions\/.*\/invoice$|\/cancel$/.test(path))addParameters([{name:'Idempotency-Key',in:'header',required:true,schema:{type:'string',minLength:8,maxLength:128},description:'Opaque key; same actor + endpoint + body returns the saved result.'}]);
    }
    const code=method==='post'&&!['/payments/payme','/payments/tezcheck','/telegram/webhook'].includes(path)?'201':'200';const response:any={description:'Muvaffaqiyatli natija',content:{'application/json':{schema:{type:'object',additionalProperties:true}}}};
    if(path==='/payments/tezcheck')response.content['application/json'].schema=obj({received:boolean});
    if(path==='/payments/{id}/refresh')response.content['application/json'].schema=ref('PaymentStatus');
    if(path==='/superadmin/integrations/tezcheck')response.content['application/json'].schema=ref('TezcheckOverview');
    if(path==='/superadmin/ai/usage')response.content['application/json'].schema=ref('AiUsageReport');
    if(path==='/catalog/home')response.content['application/json'].schema=ref('HomeFeed');
    if(path==='/mobile/app-version'||path==='/catalog/app-version')response.content['application/json'].schema=ref('MobileAppVersion');
    if(path==='/telegram/account')response.content['application/json'].schema=ref('TelegramConnection');
    if(path==='/telegram/link')response.content['application/json'].schema=ref('TelegramLink');
    if(['/telegram/disconnect','/telegram/webhook','/telegram/link/{id}/confirm','/auth/partner-forgot-password','/superadmin/customers/{id}/revoke-sessions','/superadmin/staff/{id}/revoke-sessions'].includes(path))response.content['application/json'].schema=ref('Success');
    if(path==='/catalog/news/{id}')response.content['application/json'].schema=ref('PublicArticle');
    if(path==='/ai/messages')response.content['application/json'].schema=ref('AiReply');
    if(path==='/superadmin/articles'&&method==='get')response.content['application/json'].schema=ref('Page');
    if(method==='get'&&['/catalog/entries','/catalog/ads','/catalog/compare','/customer/favorites','/support/tickets','/notifications','/superadmin/subscriptions','/superadmin/subscription-plans','/partner/ad-campaigns','/superadmin/ad-campaigns','/superadmin/reconciliation/differences'].includes(path))response.content['application/json'].schema=array({type:'object',additionalProperties:true});
    if(path==='/customer/quotes'||path==='/partner/quotes')response.content['application/json'].schema={$ref:'#/components/schemas/Quote'};
    else if(path.endsWith('/hold')||path.endsWith('/manual'))response.content['application/json'].schema={$ref:'#/components/schemas/Booking'};
    else if(path.endsWith('/checkout'))response.content['application/json'].schema={$ref:'#/components/schemas/Checkout'};
    else if(method==='get'&&pagedPaths.includes(path))response.content['application/json'].schema=ref(['/partner/bookings','/customer/bookings','/superadmin/bookings'].includes(path)?'BookingPage':['/partner/payments','/superadmin/payments'].includes(path)?'PaymentPage':path==='/superadmin/refunds'?'RefundPage':'Page');
    else if(method==='get'&&/^\/(customer|partner)\/bookings\/\{id\}$/.test(path))response.content['application/json'].schema=ref('BookingDetail');
    if(['/auth/staff/login','/auth/customer/otp/request','/auth/customer/otp/verify','/auth/me'].includes(path))response.content['application/json'].schema=ref({'/auth/staff/login':'WebSession','/auth/customer/otp/request':'OtpChallenge','/auth/customer/otp/verify':'MobileSession','/auth/me':'Actor'}[path]!);
    if(path==='/auth/refresh')response.content['application/json'].schema={oneOf:[ref('WebSession'),ref('MobileSession')]};
    if(method==='get'&&['/partner/reports','/superadmin/reports'].includes(path))response.content['application/json'].schema=ref('Report');
    if(method==='get'&&path==='/partner/reports/export')response.content={'text/csv':{schema:{type:'string'},example:'\uFEFF"Ko‘rsatkich","Qiymat","Birlik"\r\n"Bronlar soni","1","son"'}};
    if(method==='get'&&path==='/partner/reports/export.xlsx')response.content={'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet':{schema:{type:'string',format:'binary'}}};
    if(method==='get'&&path==='/media/{id}'){
      response.content=Object.fromEntries(['image/png','image/jpeg','image/webp','application/pdf'].map(mime=>[mime,{schema:{type:'string',format:'binary'}}]));
      operation.responses['302']={description:'Short-lived S3 media URL',headers:{Location:{schema:{type:'string',format:'uri'}}}};
    }
    operation.responses={...operation.responses,[code]:response};for(const status of ['401','403','404','409','422','429','503'])operation.responses[status]={description:{'401':'Sessiya yaroqsiz','403':'Ruxsat yo‘q','404':'Topilmadi','409':'Holat yoki version konflikti','422':'Validatsiya xatosi','429':'Urinishlar limiti','503':'Tashqi xizmat mavjud emas'}[status],content:{'application/json':{schema:{$ref:'#/components/schemas/ApiError'}}}};
  }
  // Zod emits JSON Schema 2020; Nest's document uses OpenAPI 3.0 syntax.
  const normalize=(v:any):any=>{
    if(Array.isArray(v))return v.map(normalize);
    if(v&&typeof v==='object'){
      const result:any={};
      for(const[k,x]of Object.entries(v)){
        if(k==='$schema')continue;
        if(k==='const')result.enum=[x];
        else if((k==='exclusiveMinimum'||k==='exclusiveMaximum')&&typeof x==='number'){result[k==='exclusiveMinimum'?'minimum':'maximum']=x;result[k]=true;}
        else result[k]=normalize(x);
      }
      return result;
    }
    return v;
  };
  return normalize(document) as OpenAPIObject;
}
