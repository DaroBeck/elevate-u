import { PDFDocument, StandardFonts, degrees, rgb } from "pdf-lib";
import { wrapPdfMath } from "./pdfMathLayout";

type Slide = {title:string; groups:readonly {label:string; lines:readonly string[]}[]};
type Deck = {title:string; lesson:number; slides:readonly Slide[]};
const group=(label:string,...lines:string[])=>({label,lines});
const slides: Readonly<Record<string,Deck>> = {
  "algebraic-fractions": {
    title:"Simplifying algebraic fractions",lesson:1,slides:[
      {title:"Know what the notation says",groups:[
        group("VOCABULARY","A term is a part joined to another by + or -.","A coefficient multiplies a variable: in 3x, it is 3.","An identity holds for every permitted value; an equation may not."),
        group("START HERE","In (6x + 9)/(3x), 3x is the denominator.","The original expression is undefined when x = 0."),
        group("QUICK CHECK","Is 2(x + 3) = 2x + 6 an equation or an identity? Why?"),
      ]},
      {title:"Factor first, then cancel",groups:[
        group("WORKED EXAMPLE","Simplify (x^2 - 25)/(x^2 - 3x - 10).",String.raw`Factor to get \frac{(x - 5)(x + 5)}{(x - 5)(x + 2)}.`,"Cancel the common factor to obtain (x + 5)/(x + 2)."),
        group("KEEP THE ORIGINAL RESTRICTIONS","The starting denominator is zero at 5 and -2. Both still stay out.","You can cancel factors, not individual terms in a sum."),
        group("TRY IT","Simplify (x^2 - 16)/(x^2 + x - 20) and state the excluded values."),
      ]},
      {title:"Clear denominators and check",groups:[
        group("WORKED EXAMPLE","Solve 3/(x - 1) + 1/2 = 2/(x - 1), with x not equal to 1.","Multiply through by 2(x - 1): 6 + x - 1 = 4.","This gives x = -1. It is allowed and satisfies the original equation."),
        group("CHECK YOUR ANSWERS","Slide 1: it is an identity, because expansion gives 2x + 6 for every x.","Slide 2: factor to obtain (x + 4)/(x + 5), excluding 4 and -5."),
        group("EXAM HABIT","Write the excluded values before multiplying, and check at the end."),
      ]},
    ],
  },
  "surds-and-indices": {
    title:"Surds, indices and square roots",lesson:2,slides:[
      {title:"Read powers before calculating",groups:[
        group("THREE USEFUL LAWS","To multiply the same base, add the indices.","A negative index means a reciprocal; it does not make the value negative.","An exponent of m/n means take the nth root and raise to the mth power."),
        group("WORKED EXAMPLE","27^(-2/3) = 1/(27^(2/3)) = 1/(3^2) = 1/9."),
        group("TRY IT","Evaluate 16^(-3/4) exactly, without using decimals."),
      ]},
      {title:"Simplify and rationalise surds",groups:[
        group("WORKED EXAMPLE","sqrt(45) + sqrt(20) = 3sqrt(5) + 2sqrt(5) = 5sqrt(5).","Only combine terms after simplifying to the same radical."),
        group("KEEP THE VALUE THE SAME","Rationalise 1/(3 + sqrt(5)) using the conjugate 3 - sqrt(5).","The denominator becomes 3^2 - 5 = 4.","So the expression equals (3 - sqrt(5))/4."),
        group("QUICK CHECK","Why is sqrt(9 + 16) not the same as sqrt(9) + sqrt(16)?"),
      ]},
      {title:"Check after squaring",groups:[
        group("WORKED EXAMPLE","Solve sqrt(x + 1) = x - 1. The right-hand side must be non-negative.","Square both sides: x + 1 = x^2 - 2x + 1, so x(x - 3) = 0.","x = 0 fails the original equation; x = 3 gives 2 = 2."),
        group("CHECK YOUR ANSWERS","Slide 1: 16^(-3/4) = 1/(2^3) = 1/8.","Slide 2: sqrt(9 + 16) = 5, but sqrt(9) + sqrt(16) = 7."),
        group("EXAM HABIT","A solution to the squared equation is only a candidate. Substitute it back."),
      ]},
    ],
  },
};

export function isPublishedFsmqSlide(key:string) {
  return Object.hasOwn(slides,key);
}

export async function renderFsmqLessonSlides(key:string,logoBytes:Uint8Array) {
  if (!isPublishedFsmqSlide(key)) return null;
  const deck=slides[key];
  const pdf=await PDFDocument.create();
  pdf.setTitle(deck.title+" – ElevateU teaching slides");
  pdf.setAuthor("ElevateU");
  pdf.setSubject("OCR 6993 FSMQ Additional Mathematics");
  const logo=await pdf.embedPng(logoBytes);
  const regular=await pdf.embedFont(StandardFonts.Helvetica);
  const bold=await pdf.embedFont(StandardFonts.HelveticaBold);
  const navy=rgb(.07,.11,.22), mist=rgb(.95,.96,.99), magenta=rgb(.74,.20,.45), grey=rgb(.32,.36,.48);
  for (const [i, slide] of deck.slides.entries()) {
    const p=pdf.addPage([840,472]);
    p.drawRectangle({x:0,y:0,width:840,height:472,color:mist});
    p.drawText("ElevateU",{x:245,y:100,size:78,font:bold,color:magenta,opacity:.055,rotate:degrees(14)});
    p.drawRectangle({x:0,y:363,width:840,height:109,color:navy});
    p.drawRectangle({x:0,y:360,width:840,height:3,color:magenta});
    const stamp=logo.scaleToFit(50,42);
    p.drawImage(logo,{x:755,y:411,...stamp});
    p.drawText("ELEVATEU  /  OCR FSMQ 6993  /  LESSON "+deck.lesson,{x:38,y:434,size:11,font:bold,color:rgb(.94,.69,.81)});
    p.drawText(slide.title,{x:38,y:391,size:32,font:bold,color:rgb(1,1,1)});
    let y=331;
    for (const g of slide.groups) {
      p.drawText(g.label,{x:40,y,size:11,font:bold,color:magenta}); y-=22;
      for (const line of g.lines) {
        for (const row of wrapPdfMath(line.replace(/\^2(?![0-9])/g,"²").replace(/\^3(?![0-9])/g,"³"),regular,14,754,20.5)) { row.draw(p,40,y-row.lift,navy); y-=row.advance; }
      }
      y-=13;
    }
    p.drawLine({start:{x:38,y:50},end:{x:802,y:50},color:rgb(.78,.80,.87),thickness:1});
    p.drawText("© ElevateU 2026  •  Original teaching material",{x:38,y:29,size:10,font:regular,color:grey});
    p.drawText(`${i+1} / ${deck.slides.length}`,{x:770,y:29,size:10,font:bold,color:grey});
  }
  return pdf.save();
}
