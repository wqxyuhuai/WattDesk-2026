const {chromium,launchOptions,previewURL}=require('./runtime.cjs');
const assert=require('node:assert/strict');

const origin=new URL(previewURL).origin;
const png=Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAusB9Y9Zf9sAAAAASUVORK5CYII=',
  'base64'
);

const ticket={
  workOrderId:'wo-1',
  workOrderNumber:'00999',
  title:'Synthetic write ticket',
  content:'Initial body',
  replyCount:2,
  readCount:0,
  status:0,
  creatorId:'user-1',
  creatorName:'Carl Wang',
  creatorEmail:'carl@example.com',
  createTime:1_764_000_000_000,
  updateTime:1_764_000_060_000,
  associationList:[{
    associationId:'plant-1',
    associationName:'Synthetic Plant',
    associationType:0,
  }],
};

const replies=[
  {
    workOrderReplyId:'reply-root',
    workOrderId:'wo-1',
    replyContent:'Existing root reply',
    creatorId:'user-2',
    creatorName:'Kyle Daniel',
    createTime:1_764_000_010_000,
  },
  {
    workOrderReplyId:'reply-child',
    workOrderId:'wo-1',
    replyParentId:'reply-root',
    replyUserId:'user-2',
    replyUserName:'Kyle Daniel',
    replyContent:'Existing child reply',
    creatorId:'user-2',
    creatorName:'Kyle Daniel',
    createTime:1_764_000_020_000,
  },
];

(async()=>{
  const browser=await chromium.launch({...launchOptions,headless:true});
  try{
    const page=await browser.newPage({viewport:{width:1545,height:1252},deviceScaleFactor:1});
    const errors=[];
    const calls=[];
    const details=new Map([['wo-1', structuredClone(ticket)]]);
    let replySequence=1;
    let delayNextDetail=false;

    page.on('pageerror',error=>errors.push(error.message));
    page.on('console',message=>{
      if(message.type()==='error'){
        const location=message.location();
        errors.push(`${message.text()} ${location.url||''}`.trim());
      }
    });

    const apiData=(path,method,body)=>{
      if(path==='/user/current'){
        return {
          userId:'user-1',
          name:'Carl Wang',
          email:'carl@example.com',
          roleNameList:['ADMIN'],
        };
      }
      if(path==='/permit/list/user-1'){
        return [
          'Add_service_ticket',
          'Edit_service_ticket',
          'Delete_service_ticket',
          'Comment_service_ticket',
          'Reply_service_ticket',
          'Edit_comment',
          'Delete_comment',
          'Edit_service_ticket_status',
        ].map(name=>({name,isGranted:true}));
      }
      if(path==='/v2/plant/list/currentUser/page'){
        return {
          records:[{plantId:'plant-1',plantName:'Synthetic Plant',sn:'SYNTH-SN'}],
          total:1,
          current:1,
          size:500,
          pages:1,
        };
      }
      if(path==='/user/list'){
        return [{associationId:'user-2',associationName:'Kyle Daniel'}];
      }
      if(path==='/company/list'){
        return [{associationId:'company-1',associationName:'Synthetic Company'}];
      }
      if(path==='/countryMap/list'||path==='/dictionary/timezone'||path==='/dictionary/CURRENCY'){
        return [];
      }
      if(path==='/workOrder/list'){
        return {
          records:[...details.values()],
          total:details.size,
          current:1,
          size:20,
          pages:1,
        };
      }
      if(method==='GET'&&/^\/workOrder\/[^/]+$/.test(path)){
        return details.get(path.split('/').at(-1))||null;
      }
      if(method==='GET'&&path.startsWith('/workOrder/reply/list/')){
        const workOrderId=path.split('/').at(-1);
        const ticketReplies=replies.filter(item=>item.workOrderId===workOrderId);
        const roots=ticketReplies.filter(item=>!item.replyParentId).map(item=>({
          ...item,
          subReplyList:ticketReplies.filter(child=>child.replyParentId===item.workOrderReplyId),
        }));
        return roots;
      }
      if(method==='POST'&&path==='/workOrder'){
        const id='wo-created';
        details.set(id,{
          ...ticket,
          workOrderId:id,
          workOrderNumber:'01000',
          title:body.title,
          content:body.content,
          associationList:body.associationList,
          updateTime:1_764_000_100_000,
        });
        return id;
      }
      if(method==='PUT'&&path==='/workOrder'){
        const current=details.get(body.workOrderId);
        details.set(body.workOrderId,{
          ...current,
          title:body.title,
          content:body.content,
          associationList:body.associationList,
        });
        return true;
      }
      if(method==='DELETE'&&/^\/workOrder\/[^/]+$/.test(path)){
        details.delete(path.split('/').at(-1));
        return true;
      }
      if(method==='PUT'&&path==='/workOrder/status'){
        const current=details.get(body.workOrderId);
        details.set(body.workOrderId,{...current,status:body.status});
        return true;
      }
      if(method==='POST'&&path==='/workOrder/reply'){
        const id=`reply-created-${replySequence++}`;
        replies.push({
          workOrderReplyId:id,
          workOrderId:body.workOrderId,
          replyParentId:body.replyParentId||null,
          replyUserId:body.replyUserId||null,
          replyUserName:body.replyUserId?'Kyle Daniel':null,
          replyContent:body.content,
          creatorId:'user-1',
          creatorName:'Carl Wang',
          associationList:body.associationList,
          createTime:1_764_000_120_000+replySequence,
        });
        return true;
      }
      if(method==='PUT'&&path==='/workOrder/reply'){
        const index=replies.findIndex(item=>item.workOrderReplyId===body.workOrderReplyId);
        if(index>=0)replies[index]={...replies[index],replyContent:body.content,associationList:body.associationList};
        return true;
      }
      if(method==='DELETE'&&path.startsWith('/workOrder/reply/')){
        const id=path.split('/').at(-1);
        const index=replies.findIndex(item=>item.workOrderReplyId===id);
        if(index>=0)replies.splice(index,1);
        delayNextDetail=true;
        return true;
      }
      if(path==='/oss/token'){
        return {accessKeyId:'a',accessKeySecret:'b',securityToken:'c'};
      }
      throw new Error(`Unhandled mocked API route: ${method} ${path}`);
    };

    await page.route('**/*',async route=>{
      const request=route.request();
      const url=new URL(request.url());
      if(url.pathname==='/dev/api-session'){
        return route.fulfill({
          status:200,
          contentType:'application/json',
          body:JSON.stringify({accessToken:'mock-access',refreshToken:'mock-refresh'}),
        });
      }
      if(url.pathname==='/dev/ticket-file-upload'){
        return route.fulfill({
          status:200,
          contentType:'application/json',
          body:JSON.stringify({url:'https://example.test/ticket-image.png'}),
        });
      }
      const proxyIndex=url.pathname.indexOf('/api/test');
      const isMockApi=url.hostname==='121.40.203.12'||proxyIndex>=0;
      if(!isMockApi)return route.continue();
      if(request.method()==='OPTIONS'){
        return route.fulfill({
          status:204,
          headers:{
            'Access-Control-Allow-Origin':origin,
            'Access-Control-Allow-Headers':[
              'Accept',
              'Accept-Language',
              'Content-Type',
              'Access-Token',
              'Refresh-Token',
              'Platform',
              'apps',
            ].join(', '),
            'Access-Control-Allow-Methods':'GET,POST,PUT,DELETE,OPTIONS',
          },
        });
      }
      const path=proxyIndex>=0
        ? url.pathname.slice(proxyIndex+'/api/test'.length)||'/'
        : url.pathname;
      const body=request.postData()?JSON.parse(request.postData()):null;
      calls.push({method:request.method(),path,body});
      try{
        if(
          request.method()==='GET'&&
          /^\/workOrder\/[^/]+$/.test(path)&&
          delayNextDetail
        ){
          delayNextDetail=false;
          await new Promise(resolve=>setTimeout(resolve,450));
        }
        const data=apiData(path,request.method(),body);
        return route.fulfill({
          status:200,
          contentType:'application/json',
          headers:{'Access-Control-Allow-Origin':origin},
          body:JSON.stringify({code:'0000',msg:'',data}),
        });
      }catch(error){
        return route.fulfill({
          status:500,
          contentType:'application/json',
          headers:{'Access-Control-Allow-Origin':origin},
          body:JSON.stringify({code:'MOCK_ERROR',msg:error.message,data:null}),
        });
      }
    });

    const ready=()=>page.waitForFunction(()=>document.documentElement.dataset.ready==='true');
    await page.goto(`${origin}/service/new?dataSource=test`,{waitUntil:'domcontentloaded'});
    await ready();
    await page.locator('.service-detail-title-input').waitFor({timeout:20_000});

    await page.locator('.service-property-plant-trigger').click();
    await page.locator('.service-plant-option[data-option="plant-1"] .plants-filter-condition-choice').click();
    await page.locator('.service-detail-title-input').fill('Created from mock');
    const body=page.locator('.service-ticket-body-input');
    await body.fill('Created body @');
    await page.locator('.service-mention-menu .wd-menu-row').first().click();
    const withUserMention=await body.inputValue();
    await body.fill(`${withUserMention} #`);
    await page.locator('.service-mention-menu .wd-menu-row').first().click();
    await page.locator('.service-ticket-edit input[type=file]').setInputFiles([{
      name:'ticket-image.png',
      mimeType:'image/png',
      buffer:png,
    }, {
      name:'ticket-log.txt',
      mimeType:'text/plain',
      buffer:Buffer.from('synthetic log'),
    }]);
    await page.locator('.service-ticket-edit').getByRole('button',{name:'Publish ticket'}).click();
    await page.waitForURL(/\/service\/wo-created(?:[/?]|$)/);
    await page.locator('.service-detail-title').waitFor();

    const createCall=calls.find(call=>call.method==='POST'&&call.path==='/workOrder');
    assert.ok(createCall,'create ticket uses POST /workOrder');
    assert.equal(createCall.body.title,'Created from mock');
    assert.deepEqual(
      createCall.body.associationList.map(item=>item.associationType).sort(),
      [0,2,3,5,6],
    );

    const composer=page.locator('.service-reply-editor--standalone .service-reply-input');
    await composer.fill('Top-level comment');
    await page.locator('.service-reply-editor--standalone .service-reply-send').click();
    await page.locator('#reply-created-1').waitFor();
    assert.ok(calls.some(call=>
      call.method==='POST'&&
      call.path==='/workOrder/reply'&&
      call.body.workOrderId==='wo-created'&&
      !call.body.replyParentId&&
      call.body.associationList.length===0
    ));

    const ownNewReply=page.locator('#reply-created-1');
    await ownNewReply.hover();
    await ownNewReply.locator('.service-comment-more').click();
    await page.getByRole('menuitem',{name:'Reply',exact:true}).click();
    const inline=page.locator('.service-reply-editor--inline .service-reply-input');
    await inline.fill('Reply to my reply');
    await page.locator('.service-reply-editor--inline .service-reply-send').click();
    await page.waitForTimeout(300);
    assert.ok(calls.some(call=>
      call.method==='POST'&&
      call.path==='/workOrder/reply'&&
      call.body.replyParentId==='reply-created-1'&&
      call.body.replyUserId==='user-1'&&
      call.body.associationList.length===0
    ));

    await ownNewReply.hover();
    await ownNewReply.locator('.service-comment-more').click();
    await page.getByRole('menuitem',{name:'Edit',exact:true}).click();
    const editReply=page.locator('#reply-created-1 .service-reply-input');
    await editReply.fill('Edited root reply');
    await page.locator('#reply-created-1').getByRole('button',{name:'Save reply'}).click();
    await page.waitForTimeout(300);
    assert.ok(calls.some(call=>
      call.method==='PUT'&&
      call.path==='/workOrder/reply'&&
      call.body.workOrderReplyId==='reply-created-1'&&
      call.body.content==='Edited root reply'&&
      call.body.associationList.length===0
    ));

    await ownNewReply.hover();
    await ownNewReply.locator('.service-comment-more').click();
    await page.getByRole('menuitem',{name:'Delete',exact:true}).click();
    await page.locator('.plants-device-confirm-actions').getByRole('button',{name:'Delete reply'}).click();
    await page.waitForTimeout(120);
    assert.equal(await page.locator('.service-detail-loading').count(),0,'silent reply refresh must not show the full-page loader');
    assert.equal(
      await page.locator('#reply-created-1').count(),
      1,
      'the old thread remains visible until the silent refresh resolves',
    );
    await page.locator('#reply-created-1').waitFor({state:'hidden',timeout:5000});
    assert.ok(calls.some(call=>
      call.method==='DELETE'&&call.path==='/workOrder/reply/reply-created-1'
    ));

    await page.locator('.service-more-button').click();
    await page.getByRole('menuitem',{name:'Edit ticket',exact:true}).click();
    await page.locator('.service-detail-title-input').fill('Edited mock ticket');
    await page.locator('.service-ticket-body-input').fill('Edited mock body');
    await page.getByRole('button',{name:'Save changes'}).click();
    await page.waitForTimeout(300);
    assert.ok(calls.some(call=>
      call.method==='PUT'&&
      call.path==='/workOrder'&&
      call.body.workOrderId==='wo-created'&&
      call.body.title==='Edited mock ticket'
    ));

    await page.getByRole('button',{name:'Mark as closed'}).click();
    await page.locator('.plants-device-confirm-actions').getByRole('button',{name:'Mark as closed'}).click();
    await page.waitForTimeout(300);
    assert.ok(calls.some(call=>
      call.method==='PUT'&&
      call.path==='/workOrder/status'&&
      call.body.workOrderId==='wo-created'&&
      call.body.status===1
    ));

    await page.locator('.service-more-button').click();
    await page.getByRole('menuitem',{name:'Delete ticket',exact:true}).click();
    await page.locator('.plants-device-confirm-actions').getByRole('button',{name:'Delete ticket'}).click();
    await page.waitForTimeout(400);
    assert.ok(calls.some(call=>
      call.method==='DELETE'&&call.path==='/workOrder/wo-created'
    ));
    assert.equal(new URL(page.url()).pathname,'/service');
    assert.deepEqual(errors,[]);
    console.log(JSON.stringify({ok:true,calls},null,2));
  }finally{
    await browser.close();
  }
})().catch(error=>{
  console.error(error);
  process.exit(1);
});
