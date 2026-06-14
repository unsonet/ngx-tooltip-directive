import {Component, ElementRef, HostListener, HostBinding, Input, OnInit, EventEmitter, Renderer2} from '@angular/core';

@Component({
    selector: 'tooltip',
    templateUrl: './tooltip.component.html',
    host: {
        'class': 'tooltip'
    },
    styleUrls: ['./tooltip.component.sass'],
    standalone:false,
})

export class TooltipComponent {
    _show: boolean = false;
    events = new EventEmitter();

    @Input() data: any;

    @HostBinding('style.top') hostStyleTop!: string;
    @HostBinding('style.left') hostStyleLeft!: string;
    @HostBinding('style.z-index') hostStyleZIndex!: number;
    @HostBinding('style.transition') hostStyleTransition!: string;
    @HostBinding('style.width') hostStyleWidth!: string | number;
    @HostBinding('style.max-width') hostStyleMaxWidth!: string | number;
    @HostBinding('style.pointer-events') hostStylePointerEvents!: string;
    @HostBinding('class.tooltip-show') hostClassShow!: boolean;
    @HostBinding('class.tooltip-shadow') hostClassShadow!: boolean;
    @HostBinding('class.tooltip-light') hostClassLight!: boolean;

    @HostListener('transitionend', ['$event'])
    transitionEnd(event:any) {
        if (this.show) {
            this.events.emit({
                type: 'shown'
            });
        }
    }

    @Input() set show(value: boolean) {
        if (value) {
            this.setPosition();
        }
        this._show = this.hostClassShow = value;
    }
    get show(): boolean {
        return this._show;
    }

    get placement() {
        return this.data.options.placement;
    }

    get autoPlacement() {
        return this.data.options.autoPlacement;
    }

    get element() {
        return this.data.element;
    }

    get elementPosition() {
        return this.data.elementPosition;
    }

    get options() {
        return this.data.options;
    }

    get value() {
        return this.data.value;
    }

    get tooltipOffset(): number {
        return Number(this.data.options.offset);
    }

    get isThemeLight() {
        return this.options['theme'] === 'light';
    }

    constructor(private elementRef: ElementRef, private renderer: Renderer2) {}

    ngOnInit() {
        this.setCustomClass();
        this.setStyles();
    }

    setPosition(): void {
        if (this.setHostStyle(this.placement)) {
            this.setPlacementClass(this.placement);
            return;
        } else {
            /* Is tooltip outside the visible area */
            const placements = Array.from(new Set([this.placement].concat(['top', 'right', 'bottom', 'left'])));
            let isPlacementSet;

            for (const placement of placements) {
                if (this.setHostStyle(placement)) {
                    this.setPlacementClass(placement);
                    isPlacementSet = true;
                    return;
                }
            }

            /* Set original placement */
            if (!isPlacementSet) {
                this.setHostStyle(this.placement, true);
                this.setPlacementClass(this.placement);
            }
        }
    }


    setPlacementClass(placement: string): void {
        const placements = ['top', 'right', 'bottom', 'left'];
        for (const placement of placements) {
            this.renderer.removeClass(this.elementRef.nativeElement, 'tooltip-' + placement);
        }
        this.renderer.addClass(this.elementRef.nativeElement, 'tooltip-' + placement);
    }

   setHostStyle(placement: string, disableAutoPlacement: boolean = false): boolean {
    const tooltip = this.elementRef.nativeElement;
    const elemRect = this.element.getBoundingClientRect();
    const tooltipHeight = tooltip.offsetHeight;
    const tooltipWidth = tooltip.offsetWidth;
    const elemHeight = elemRect.height;
    const elemWidth = elemRect.width;

    // Получаем scrollContext
    const scrollContext = this.options['scrollContext'];
    const scrollY = scrollContext === window
        ? window.pageYOffset
        : (scrollContext instanceof ElementRef ? scrollContext.nativeElement.scrollTop : scrollContext.scrollTop);
    const scrollX = scrollContext === window
        ? window.pageXOffset
        : (scrollContext instanceof ElementRef ? scrollContext.nativeElement.scrollLeft : scrollContext.scrollLeft);

    // Получаем zoom на <html>
    const htmlZoom = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--zoom')) || 1;

    let topStyle = 0;
    let leftStyle = 0;

    // Рассчитываем top с учетом scrollY и zoom
    if (placement === 'top') {
        topStyle = elemRect.top + scrollY * htmlZoom - (tooltipHeight + this.tooltipOffset);
    } else if (placement === 'bottom') {
        topStyle = elemRect.top + scrollY * htmlZoom + elemHeight + this.tooltipOffset;
    }

    if (placement === 'left') {
        leftStyle = elemRect.left + scrollX - (tooltipWidth + this.tooltipOffset);
        topStyle = elemRect.top + scrollY * htmlZoom + elemHeight / 2 - tooltipHeight / 2;
    } else if (placement === 'right') {
        leftStyle = elemRect.left + scrollX + elemWidth + this.tooltipOffset;
        topStyle = elemRect.top + scrollY * htmlZoom + elemHeight / 2 - tooltipHeight / 2;
    } else {
        // center horizontally
        leftStyle = elemRect.left + scrollX + elemWidth / 2 - tooltipWidth / 2;
    }

    // Auto placement проверка
    if (this.autoPlacement && !disableAutoPlacement) {
        const bodyHeight = scrollContext === window
            ? window.innerHeight + scrollY
            : scrollContext.offsetHeight + scrollY;
        const bodyWidth = scrollContext === window
            ? document.body.offsetWidth
            : scrollContext.offsetWidth;

        const topEdge = topStyle;
        const bottomEdge = topStyle + tooltipHeight;
        const leftEdge = leftStyle;
        const rightEdge = leftStyle + tooltipWidth;

        if (topEdge < 0 || bottomEdge > bodyHeight || leftEdge < 0 || rightEdge > bodyWidth) {
            return false;
        }
    }

    // Применяем стили
    this.hostStyleTop = topStyle + 'px';
    this.hostStyleLeft = leftStyle + 'px';

    return true;
}















    setZIndex(): void {
        if (this.options['zIndex'] !== 0) {
            this.hostStyleZIndex = this.options['zIndex'];
        }
    }

    setPointerEvents(): void {
        if (this.options['pointerEvents']) {
            this.hostStylePointerEvents = this.options['pointerEvents'];
        }
    }

    setCustomClass(){
        if (this.options['tooltipClass']) {
            this.options['tooltipClass'].split(' ').forEach((className:any) => {
                this.renderer.addClass(this.elementRef.nativeElement, className);
            });
        }
    }

    setAnimationDuration() {
        if (Number(this.options['animationDuration']) != this.options['animationDurationDefault']) {
            this.hostStyleTransition = 'opacity ' + this.options['animationDuration'] + 'ms';
        }
    }

    setStyles() {
        this.setZIndex();
        this.setPointerEvents();
        this.setAnimationDuration();

        this.hostClassShadow = this.options['shadow'];
        this.hostClassLight = this.isThemeLight;
        this.hostStyleMaxWidth = this.options['maxWidth'];
        this.hostStyleWidth = this.options['width'] ? this.options['width'] : '';
    }
}
