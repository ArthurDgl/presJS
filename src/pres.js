
class Presentation {
    constructor() {
        this.viewports = [];
        this.slides = [];
        this.currentIndex = 0;
        document.body.transformOrigin = "0 0";
        document.body.style.overflow = "hidden";
        document.body.style.margin = "0";
        document.body.style.padding = "0";

        this.registerNextAndPrevious();
        this.registerClick();
    }

    setOrder(order) {
        this.slides = order;
        this.currentIndex = 0;
    }

    setBackground(color) {
        document.body.style.backgroundColor = color;
    }

    createViewport(position, angle, scale) {
        const index = this.viewports.length;
        this.viewports.push(new Viewport(this, index, position, angle, scale));
        this.slides.push(index);
        return this.viewports[index];
    }

    selectViewport(viewport) {
        if (!(viewport instanceof Viewport)) {
            throw new Error("viewport must be an instance of Viewport");
        }
        if (viewport == null) {
            throw new Error("viewport cannot be null");
        }

        viewport.select();
        this.viewports.filter((vp, i) => i !== viewport.index).forEach(vp => vp.unselect(viewport));
    }

    start() {
        if (this.viewports.length <= 0) {
            throw new Error("No viewports available");
        }

        this.selectViewport(this.viewports[this.currentIndex]);
    }

    registerNextAndPrevious() {
        document.addEventListener('keydown', (event) => {
            if (event.key === 'ArrowRight') {
                const nextIndex = (this.currentIndex + 1) % this.slides.length;
                const nextViewport = this.viewports[this.slides[nextIndex]];
                this.selectViewport(nextViewport);
                this.currentIndex = nextIndex;
            } else if (event.key === 'ArrowLeft') {
                const previousIndex = (this.currentIndex - 1 + this.slides.length) % this.slides.length;
                const previousViewport = this.viewports[this.slides[previousIndex]];
                this.selectViewport(previousViewport);
                this.currentIndex = previousIndex;
            }
        });
    }

    registerClick() {
        document.addEventListener('click', (event) => {
            this.viewports.forEach(vp => {
                vp.elements.forEach(e => e.onClick());
            });
        });
    }
}

class Vector2 {
    constructor(x, y) {
        this.x = x;
        this.y = y;
    }

    static fromArray(arr) {
        return new Vector2(arr[0], arr[1]);
    }

    static fromObject(obj) {
        return new Vector2(obj.x, obj.y);
    }

    static fromAngle(angle) {
        return new Vector2(Math.cos(angle), Math.sin(angle));
    }

    static fromPolar(radius, angle) {
        return new Vector2(radius * Math.cos(angle), radius * Math.sin(angle));
    }

    static add(v1, v2) {
        return new Vector2(v1.x + v2.x, v1.y + v2.y);
    }

    static subtract(v1, v2) {
        return new Vector2(v1.x - v2.x, v1.y - v2.y);
    }

    static multiply(v, scalar) {
        return new Vector2(v.x * scalar, v.y * scalar);
    }

    static multiplyEach(v1, v2) {
        return new Vector2(v1.x * v2.x, v1.y * v2.y);
    }

    static divide(v, scalar) {
        return new Vector2(v.x / scalar, v.y / scalar);
    }

    static dot(v1, v2) {
        return v1.x * v2.x + v1.y * v2.y;
    }

    getAngle() {
        return Math.atan2(this.y, this.x);
    }

    getMagnitudeSquared() {
        return this.x * this.x + this.y * this.y;
    }

    _getMagnitude() {
        return Math.sqrt(this.getMagnitudeSquared());
    }

    getMagnitude() {
        if (this._magnitude === undefined || this._magnitudeHasChanged) {
            this._magnitude = this._getMagnitude();
            this._magnitudeHasChanged = false;
        }
        return this._magnitude;
    }

    getPolar() {
        return new Vector2(this.getMagnitude(), this.getAngle());
    }

    add(v) {
        this.x += v.x;
        this.y += v.y;
        this._magnitudeHasChanged = true;
    }

    subtract(v) {
        this.x -= v.x;
        this.y -= v.y;
        this._magnitudeHasChanged = true;
    }

    multiply(scalar) {
        this.x *= scalar;
        this.y *= scalar;
        this._magnitudeHasChanged = true;
    }

    multiplyEach(v) {
        this.x *= v.x;
        this.y *= v.y;
        this._magnitudeHasChanged = true;
    }

    divide(scalar) {
        this.x /= scalar;
        this.y /= scalar;
        this._magnitudeHasChanged = true;
    }

    rotate(angle) {
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const x = this.x;
        const y = this.y;
        this.x = x * cos - y * sin;
        this.y = x * sin + y * cos;
    }

    copy() {
        return new Vector2(this.x, this.y);
    }
}

class Viewport {
    constructor(pres, index, position, angle, scale) {
        if (!(position instanceof Vector2)) {
            throw new Error("position must be an instance of Vector2");
        }
        this.index = index;
        this.position = position;
        this.angle = angle;
        this.scale = scale;

        this.selected = false;

        if (index >= 0) {
            this.pres = pres;
            this.elements = [];

            this.node = document.createElement("div");
            this.node.style.position = "absolute";
            this.node.style.left = "0";
            this.node.style.top = "0";
            this.node.style.width = "100vw";
            this.node.style.height = "100vh";
            this.node.style.transformOrigin = "50% 50%";
            this.node.style.transition = "transform 0.2s ease";
            this.node.style.willChange = "transform";
            this.unselect(new Viewport(null, -1, new Vector2(0, 0), 0, 1));
            document.body.appendChild(this.node);

            this.initializeCanvas();
        }
    }

    addElement(element) {
        this.elements.push(element);
    }

    select() {
        this.selected = true;
        this.node.style.zIndex = 1;
        this.node.style.transform = '';

        this.elements.forEach(e => e.onSelect());
    }

    worldToLocal(position, angle, scale) {
        const localPosition = position.copy();
        localPosition.subtract(this.position);
        localPosition.rotate(-this.angle);
        localPosition.divide(this.scale);

        const localAngle = angle - this.angle;
        const localScale = scale / this.scale;
        return { position: localPosition, angle: localAngle, scale: localScale };
    }

    unselect(otherViewport) {
        this.selected = false;
        const { position: totalPosition, angle: totalAngle, scale: totalScale } = otherViewport.worldToLocal(this.position, this.angle, this.scale);

        this.node.style.zIndex = 0;
        this.node.style.transform = `translate(${totalPosition.x}px, ${totalPosition.y}px) rotate(${totalAngle}rad) scale(${totalScale})`;

        this.elements.forEach(e => e.onDeselect());
    }

    setBackground(color) {
        this.node.style.backgroundColor = color;
    }

    initializeCanvas() {
        this.canvas = document.createElement("canvas");
        this.canvas.width = window.innerWidth;
        this.canvas.height = window.innerHeight;
        this.canvas.style.position = "absolute";
        this.canvas.style.left = "0";
        this.canvas.style.top = "0";
        this.node.appendChild(this.canvas);

        this.ctx = this.canvas.getContext("2d");
        this.ctx.translate(this.canvas.width / 2, this.canvas.height / 2);
    }

    stroke(color, width) {
        this.strokeColor(color);
        this.strokeWidth(width);
    }

    strokeColor(color) {
        this.ctx.strokeStyle = color;
    }

    strokeWidth(width) {
        this.ctx.lineWidth = width;
    }

    drawLine(start, end) {
        if (!(start instanceof Vector2) || !(end instanceof Vector2)) {
            throw new Error("start and end must be instances of Vector2");
        }

        const ctx = this.ctx;
        ctx.beginPath();
        ctx.moveTo(start.x, start.y);
        ctx.lineTo(end.x, end.y);
        ctx.stroke();
    }

    drawRect(position, size, centered = true) {
        if (!(position instanceof Vector2) || !(size instanceof Vector2)) {
            throw new Error("position and size must be instances of Vector2");
        }

        if (centered) {
            position = position.copy();
            position.subtract(new Vector2(size.x / 2, size.y / 2));
        }

        const ctx = this.ctx;
        ctx.beginPath();
        ctx.rect(position.x, position.y, size.x, size.y);
        ctx.stroke();
    }

    drawDebugViewport() {
        const ctx = this.ctx;
        ctx.save();
        ctx.lineWidth = 4;
        ctx.translate(-this.canvas.width / 2, -this.canvas.height / 2);
        // Draw alternating red and blue segment along the edges of the viewport to indicate its boundaries
        const segmentNumber = 20;
        for (let i = 0; i < segmentNumber; i++) {
            const color = i % 2 === 0 ? 'red' : 'blue';
            ctx.strokeStyle = color;
            ctx.beginPath();
            // Top edge & Bottom edge
            ctx.moveTo((i * this.canvas.width) / segmentNumber, 0);
            ctx.lineTo(((i + 1) * this.canvas.width) / segmentNumber, 0);
            ctx.moveTo((i * this.canvas.width) / segmentNumber, this.canvas.height);
            ctx.lineTo(((i + 1) * this.canvas.width) / segmentNumber, this.canvas.height);
            // Right edge & Left edge
            ctx.moveTo(this.canvas.width, (i * this.canvas.height) / segmentNumber);
            ctx.lineTo(this.canvas.width, ((i + 1) * this.canvas.height) / segmentNumber);
            ctx.moveTo(0, (i * this.canvas.height) / segmentNumber);
            ctx.lineTo(0, ((i + 1) * this.canvas.height) / segmentNumber);
            ctx.stroke();
        }
        ctx.restore();
    }
}

class PositionMode {
    static CENTER = 0;
    static TOP_CENTER = 1;
    static TOP_LEFT = 2;
    static BOTTOM_CENTER = 3;
    static BOTTOM_RIGHT = 4;
}

class AppearanceMode {
    static ALWAYS = 0;
    static SELECTED = 1;
    static SELECTED_STAY = 4;
    static SELECTED_CLICK = 2;
    static SELECTED_CLICK_STAY = 3;
}

class Element {
    constructor(viewport, position) {
        this.parentViewport = viewport;
        this.parentViewport.addElement(this);
        this.position = position;

        this.node = document.createElement("div");
        this.parentViewport.node.appendChild(this.node);
        
        const st = this.node.style;
        st.position = "absolute";
        st.transformOrigin = "0 0";
        
        this.updatePositionMode();
    }

    setAppearanceMode(appearanceMode) {
        this.appearanceMode = appearanceMode;
        this.updateAppearanceMode();
    }

    updateAppearanceMode() {
        switch (this.appearanceMode) {
            case AppearanceMode.SELECTED:
                this.onDeselect = () => {
                    this.node.hidden = true;
                }
                // IMPORTANT DO NOT BREAK OR INSERT A CASE HERE !!
            case AppearanceMode.SELECTED_STAY:
                this.onSelect = () => {
                    this.node.hidden = false;
                }
                this.node.hidden = !this.parentViewport.selected;
                break;
            case AppearanceMode.SELECTED_CLICK:
                this.onDeselect = () => {
                    this.node.hidden = true;
                }
                // IMPORTANT DO NOT BREAK OR INSERT A CASE HERE !!
            case AppearanceMode.SELECTED_CLICK_STAY:
                this.onClick = () => {
                    if (this.parentViewport.selected) {
                        this.node.hidden = false;
                    }
                }
                this.node.hidden = true;
                break;
            case AppearanceMode.ALWAYS:
            default:
                break;
        }
    }

    onSelect() {

    }

    onDeselect() {

    }

    onClick() {

    }

    setPositionMode(positionMode) {
        this.positionMode = positionMode;
        this.updatePositionMode();
    }

    setTranslate(xString, yString) {
        this.node.style.transform = `translate(calc(${this.position.x}px + ${xString}), calc(${this.position.y}px + ${yString}))`;
    }

    updatePositionMode() {
        const st = this.node.style;
        switch (this.positionMode) {
            case PositionMode.TOP_LEFT:
                st.left = "0px";
                st.top = "0px";
                this.setTranslate("0px", "0px");
                break;
            case PositionMode.TOP_CENTER:
                st.left = "50%";
                st.top = "0px";
                this.setTranslate("-50%", "0px");
                break;
            case PositionMode.BOTTOM_CENTER:
                st.left = "50%";
                st.top = "100%";
                this.setTranslate("-50%", "-100%");
                break;
            case PositionMode.BOTTOM_RIGHT:
                st.left = "100%";
                st.top = "100%";
                this.setTranslate("-100%", "-100%");
                break;
            case PositionMode.CENTER:
            default:
                st.left = "50%";
                st.top = "50%";
                this.setTranslate("-50%", "-50%");
                break;
        }
    }
}

class TextElement extends Element {
    constructor(viewport, position, text, fontSize, color) {
        super(viewport, position);
        this.text = text;
        this.fontSize = fontSize ?? '1em';
        this.color = color ?? 'white';

        this.createElement();
    }

    createElement() {
        this.textElement = document.createElement("p");
        this.textElement.style.fontSize = `${this.fontSize}`;
        this.textElement.style.color = this.color;
        this.textElement.innerText = this.text;
        this.node.appendChild(this.textElement);
    }
}