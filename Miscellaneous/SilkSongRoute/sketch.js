//
//Miguel Rodríguez
//

p5.disableFriendlyErrors = true
let WIDTH = 600
let HEIGHT = 600
let mapImg

let xOff = 0
let yOff = 0
let prevMouseX = 0
let prevMouseY = 0
let zoom = 1

let imgW, imgH  

let undoStack = []

let vID = 0

let startVertex = null
let endVertex = null

let mode = 'route'
let clickedVertex = null

let path = null

let graph = {
    edges: new Set(),       //id1_v - id2_v
    vertices: new Map()     //id - pos
}

function stringifyGraph(graph){
    let edges = Array.from(graph.edges)
    let vertices = Array.from(graph.vertices).map(([k, v]) => [k, {x: parseFloat(v.x.toFixed(4)), y: parseFloat(v.y.toFixed(4))}])
    return JSON.stringify({edges, vertices})
}


async function setup(){
    WIDTH = windowWidth
    HEIGHT = windowHeight
    let cnv = createCanvas(WIDTH, HEIGHT)
    cnv.elt.addEventListener("contextmenu", e => e.preventDefault());

    mapImg = await loadImage('map.png')
    imgW = WIDTH
    imgH = HEIGHT

    //graph = getItem('graphData') ? deserializeGraph(JSON.parse(getItem('graphData'))) : {edges: new Set(), vertices: new Map()}
    graph = deserializeGraph((silksongMap))
    vID = graph.vertices.size > 0 ? Math.max(...Array.from(graph.vertices.keys())) + 1 : 0
    // undoStack = getItem('undoStackData') ? JSON.parse(getItem('undoStackData')) : []
    // vID = getItem('vID') ? parseInt(getItem('vID')) : 0
}

function keyPressed(){
    if(keyCode == 32) mode = mode == 'creating' ? 'route' : 'creating'
    if(key == 'z'){
        let lastAction = undoStack.pop()
        clickedVertex = null
        if(lastAction){
            if(lastAction.type == 'vertex'){
                graph.vertices.delete(lastAction.vertex)
                //also delete edges connected to this vertex
                for(let edge of graph.edges){
                    const [izq, dch] = edge.split("-")
                    if(izq == lastAction.vertex || dch == lastAction.vertex){
                        graph.edges.delete(edge)
                    }
                }
            }
            else if(lastAction.type == 'edge'){
                graph.edges.delete(lastAction.edge)
            }
        }
    }
    if(key == 's'){
        let graphData = stringifyGraph(graph)
        storeItem('graphData', graphData)
        let undoStackData = JSON.stringify(undoStack)
        storeItem('undoStackData', undoStackData)
        storeItem('vID', vID)
    }
    if(key == 'd'){
        //delete local storage
        removeItem('graphData')
        removeItem('undoStackData')
    }
}

function mousePressed(event){
    if(mode == 'creating'){
        if(event.button == 2){
            clickedVertex = null
            return
        }
        let pos = getRelativePos(mouseX, mouseY)
        let vertexID = null
        for(let [k, v] of graph.vertices){
            if(squaredDistance(v.x*imgW, v.y*imgH, pos.x, pos.y) < 6){
                vertexID = k
                break
            }
        }
        if(vertexID != null){
            if(clickedVertex != null){
                //make connection
                graph.edges.add(clickedVertex + '-' + vertexID)
                undoStack.push({type: 'edge', edge: clickedVertex + '-' + vertexID})
                if(undoStack.length > 100) undoStack.shift()
                clickedVertex = null
            }
            else{
                clickedVertex = vertexID
            }
        }
    }

}


function mouseDragged() {
    if(!prevMouseX) prevMouseX = mouseX
    if(!prevMouseY) prevMouseY = mouseY
    let dx = mouseX - prevMouseX; // Change in mouse X
    let dy = mouseY - prevMouseY; // Change in mouse Y
    xOff += dx;
    yOff += dy;
    prevMouseX = mouseX;
    prevMouseY = mouseY;
}

function mouseReleased() {
    prevMouseX = undefined
    prevMouseY = undefined
}

function mouseWheel(event) {
    let worldX = (mouseX - xOff) / zoom;
    let worldY = (mouseY - yOff) / zoom;
    zoom -= event.delta / 1000;
    zoom = Math.max(0.1, Math.min(zoom, 4));
    xOff = mouseX - worldX * zoom;
    yOff = mouseY - worldY * zoom;
    return false;
}

function doubleClicked(){
    if(mode == 'route'){
        let pos = getRelativePos(mouseX, mouseY)
        let vertexID = null
        let bestDist = Infinity
        for(let [k, v] of graph.vertices){
            let d = squaredDistance(v.x*imgW, v.y*imgH, pos.x, pos.y)
            if(d < bestDist){
                vertexID = k
                bestDist = d
            }
        }
        if(vertexID != null){
            if(startVertex == null){
                startVertex = vertexID
            }
            else if(endVertex == null){
                endVertex = vertexID
            }
        }
        if(startVertex != null && endVertex != null){
            path = findShortestPath(graph, startVertex, endVertex)
            console.log('Shortest path from vertex ' + startVertex + ' to vertex ' + endVertex + ':', path)
            startVertex = null
            endVertex = null
        }
    }
    else{
        let pos = getRelativePos(mouseX, mouseY)
        graph.vertices.set(vID, {x: pos.x/imgW, y: pos.y/imgH}) //this way the graph is independent of the image size
        undoStack.push({type: 'vertex', vertex: vID})
        if(undoStack.length > 100) undoStack.shift()
        if(clickedVertex != null){
            graph.edges.add(clickedVertex + '-' + vID)
            undoStack.push({type: 'edge', edge: clickedVertex + '-' + vID})
            if(undoStack.length > 100) undoStack.shift()
            clickedVertex = vID
        }
        vID++
    }
    
}

function draw(){
    background(0)

    

    push()
    translate(xOff, yOff)
    scale(zoom)

    image(mapImg, 0, 0, WIDTH, HEIGHT)

    
    // stroke(255)
    // strokeWeight(1)
    // for(let edge of graph.edges){
    //     const [izq, dch] = edge.split("-")
    //     let v1 = graph.vertices.get(parseInt(izq))
    //     let v2 = graph.vertices.get(parseInt(dch))
    //     line(v1.x*imgW, v1.y*imgH, v2.x*imgW, v2.y*imgH)
    // }
    // fill(255, 0, 0)
    // stroke(255)
    // strokeWeight(1)
    // for(let [k, v] of graph.vertices){
    //     if(k == clickedVertex) fill(0, 255, 0)
    //     else fill(255, 0, 0)
    //     ellipse(v.x*imgW, v.y*imgH, 3, 3)

    //     // push()
    //     // stroke(255)
    //     // fill(0)
    //     // textSize(3)
    //     // textAlign(CENTER, CENTER)
    //     // text(k, v.x*imgW, v.y*imgH)
    //     // pop()
    // }
    if(startVertex != null){
        let v = graph.vertices.get(parseInt(startVertex))
        fill(0, 255, 0)
        stroke(255)
        strokeWeight(1)
        ellipse(v.x*imgW, v.y*imgH, 6, 6)
    }
    if(endVertex != null){
        let v = graph.vertices.get(parseInt(endVertex))
        fill(255, 0, 0)
        stroke(255)
        strokeWeight(1)
        ellipse(v.x*imgW, v.y*imgH, 6, 6)
    }
    if(path){
        stroke(0, 255, 0)
        strokeWeight(2)
        for(let i = 0; i < path.length - 1; i++){
            let v1 = graph.vertices.get(parseInt(path[i]))
            let v2 = graph.vertices.get(parseInt(path[i+1]))
            line(v1.x*imgW, v1.y*imgH, v2.x*imgW, v2.y*imgH)
        }
    }
    pop()

    fill(255)
    stroke(0)
    textSize(16)
    text('Double click somewhere in the map to set the starting point, then double click somewhere else to set the ending point. The shortest path will be calculated and displayed.', 10, 20)

}

function getRelativePos(x, y){
    let worldX = (x - xOff) / zoom;
    let worldY = (y - yOff) / zoom;
    return {x: worldX, y: worldY};
}

function windowResized(){
    WIDTH = windowWidth
    HEIGHT = windowHeight
    resizeCanvas(WIDTH, HEIGHT)
    imgW = WIDTH
    imgH = HEIGHT
}

function findShortestPath(graph, start, end) {
  start = Number(start); end = Number(end)

  // neighbor list with edge lengths: id -> [{ to, w }]
  const adj = new Map()
  for (const id of graph.vertices.keys()) adj.set(id, [])
  for (const edge of graph.edges) {
    const [a, b] = edge.split("-").map(Number)
    const va = graph.vertices.get(a), vb = graph.vertices.get(b)
    // native image pixels, so distances don't depend on the window's shape
    const w = Math.hypot((va.x - vb.x) * mapImg.width, (va.y - vb.y) * mapImg.height)
    adj.get(a).push({ to: b, w })
    adj.get(b).push({ to: a, w })
  }

  const dist = new Map([[start, 0]])   // best known distance to each vertex
  const prev = new Map()               // where we came from, to rebuild the path
  const done = new Set()

  while (true) {
    // pick the closest vertex we haven't finished yet
    let u = null
    for (const [v, d] of dist) {
      if (!done.has(v) && (u === null || d < dist.get(u))) u = v
    }
    if (u === null) return null        // ran out of vertices: no path
    if (u === end) break
    done.add(u)

    for (const { to, w } of adj.get(u)) {
      const nd = dist.get(u) + w
      if (!dist.has(to) || nd < dist.get(to)) {
        dist.set(to, nd)
        prev.set(to, u)
      }
    }
  }

  const path = [end]
  while (path[0] !== start) path.unshift(prev.get(path[0]))
  return path
}

function deserializeGraph(graphData){
    let graph = {
        edges: new Set(graphData.edges),
        vertices: new Map(graphData.vertices)
    }
    return graph
}