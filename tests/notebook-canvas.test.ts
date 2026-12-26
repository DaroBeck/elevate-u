import assert from "node:assert/strict";
import test from "node:test";
import {
  addCanvasArrow, canvasArrowPath, canvasHome, emptyCanvas, fitNotebookCanvas, moveCanvasCard, arrangeCanvasCards, resizeCanvasCard, canvasGroupBounds, moveCanvasGroup, removeCanvasGroup,
  parseNotebookCanvas, positionCanvasCard, removeCanvasCard, screenToCanvas, zoomCanvas, type NotebookCanvasData,
} from "../src/lib/notebookCanvas";

const fixture:NotebookCanvasData={...emptyCanvas,cards:[
  {id:"first",x:20,y:80,title:"Gas exchange",body:"A larger surface increases diffusion.",color:"mint"},
  {id:"second",x:400,y:100,title:"",body:"Compare to the surface area example.",color:"rose",noteId:"biology-notes"},
]};

test("portable canvas round-trips independent card content, note refs, arrows, labels and camera",()=>{
  const data=addCanvasArrow(fixture,"arrow","first","second");
  data.arrows[0].label="increases";
  data.view={x:-40,y:120,zoom:1.4};
  const parsed=parseNotebookCanvas(JSON.stringify(data));
  assert.deepEqual(parsed,data);
  assert.equal(parsed?.cards[1].noteId,"biology-notes");
});

test("import bounds data, ignores duplicate/dangling edges and rejects wrong versions",()=>{
  const data={...fixture,cards:[...fixture.cards,{...fixture.cards[0]},{id:"wrong",x:null,y:0,title:"broken"}],
    arrows:[{id:"a",from:"first",to:"second",label:"good"},{id:"b",from:"first",to:"second",label:"duplicate"},
      {id:"c",from:"first",to:"missing"}, {id:"d",from:"second",to:"second"}],
    view:{x:2e9,y:0,zoom:100}};
  const imported=parseNotebookCanvas(JSON.stringify(data));
  assert.equal(imported?.cards.length,2);
  assert.deepEqual(imported?.arrows.map(row=>row.id),["a"]);
  assert.ok((imported?.view.zoom??0)<2);
  assert.ok((imported?.view.x??0)<2e9);
  assert.equal(parseNotebookCanvas(JSON.stringify({...data,version:6})),null);
  assert.equal(parseNotebookCanvas("["),null);
  assert.equal(parseNotebookCanvas(JSON.stringify({...data,cards:Array(121).fill(fixture.cards[0])})),null);
});

test("camera zoom preserves cursor anchor, and fit centers the visible cards",()=>{
  const pointer={x:180,y:200};
  const camera={x:20,y:50,zoom:1.15};
  assert.deepEqual(screenToCanvas(zoomCanvas(camera,1.35,pointer),pointer),screenToCanvas(camera,pointer));
  const fitted=fitNotebookCanvas(fixture.cards,{width:800,height:540});
  assert.ok(fitted.zoom<=1.05 && fitted.zoom>.35);
  assert.deepEqual(fitNotebookCanvas([],{width:1,height:1}),canvasHome);
});

test("card move snaps inside a bounded world; removing the card removes just its connected edges",()=>{
  const arrows=addCanvasArrow(addCanvasArrow(fixture,"a","first","second"),"b","second","first");
  const moved=moveCanvasCard(arrows,"second",{x:62500,y:77});
  assert.equal(moved.cards[1].x,25000);
  assert.equal(moved.cards[1].y,80);
  assert.equal(moved.arrows.length,2);
  assert.equal(removeCanvasCard(moved,"second").arrows.length,0);
  assert.equal(removeCanvasCard(moved,"second").cards.length,1);
  assert.strictEqual(addCanvasArrow(moved,"again","first","second"),moved);
});

test("new cards can be positioned without stacking, and arrow paths remain finite even on overlapping cards",()=>{
  const next=positionCanvasCard(fixture,{x:20,y:80});
  assert.notDeepEqual(next,{x:20,y:80});
  const distinct=canvasArrowPath(fixture.cards[0],fixture.cards[1]);
  const overlap=canvasArrowPath(fixture.cards[0],fixture.cards[0]);
  for(const path of [distinct,overlap]){
    assert.match(path.d,/^M .* C /);
    assert.doesNotMatch(path.d,/NaN|Infinity/);
    assert.ok(Number.isFinite(path.label.x)&&Number.isFinite(path.label.y));
  }
});


test("larger grouped cards and styled edges survive import, move, and arrange",()=>{
  const input:NotebookCanvasData={...fixture,groups:[{id:"cluster",title:"Mechanisms",color:"mint"}],cards:fixture.cards.map(c=>({...c,groupId:"cluster"}))};
  const enlarged=resizeCanvasCard(input,"second",400,360);
  enlarged.arrows=[{id:"link",from:"first",to:"second",label:"depends on",line:"dashed",direction:"both",color:"rose"}];
  assert.deepEqual(parseNotebookCanvas(JSON.stringify(enlarged)),enlarged);
  const bounds=canvasGroupBounds(enlarged.cards,"cluster")!;
  assert.ok(bounds.width>600&&bounds.height>360);
  const moved=moveCanvasGroup(enlarged,"cluster",40,80);
  assert.equal(moved.cards[0].x-enlarged.cards[0].x,40);
  assert.equal(moved.cards[1].y-enlarged.cards[1].y,80);
  const arranged=arrangeCanvasCards(moved);
  assert.equal(arranged.arrows[0].id,"link");assert.equal(arranged.cards[1].width,400);
  const ungrouped=removeCanvasGroup(arranged,"cluster");
  assert.equal(ungrouped.cards.length,2);assert.ok(ungrouped.cards.every(c=>!c.groupId));
  assert.equal(ungrouped.arrows.length,1);
});
