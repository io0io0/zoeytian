
/* Custom Cursor scripts: */ 

jQuery(document).ready(function(){
function uc_custom_cursor_elementor_f40fb90_start(){
			
		
var objWidget = jQuery("#uc_custom_cursor_elementor_f40fb90");
var selectedCursor = objWidget.data("cursor");
var objParentTemplate = objWidget.parents(".uc-template-holder");
var isInTemplate = objParentTemplate && objParentTemplate.length > 0;
  
// Start cursor-1: Custom Cursor
// End cursor-1: Custom Cursor

// Start cursor-2: Custom Cursor
  var ueObjCursor = objWidget.find(".ue-custom-cursor");
  var objCustomCursor = objWidget.find(".ue_cursor-item--2");
  var customCursorApplyTo = "page";
  var objApplyTo = jQuery('.mySection1, .mySection2, #mySection3');
  var isMouseOver = false;
  var attentionGrabberClass = "ue-floating-chat-blink";
 
  /**
  * on obj apply to mouseleave hide cursor
  */
  function onObjApplyMouseleave(){
    isMouseOver = false;
  	objCustomCursor.hide();    
  }
 
  /**
  * on obj apply to mouseenter hide cursor
  */
  function onObjApplyMouseenter(){
    isMouseOver = true;
  	objCustomCursor.show();
  }
 
  /**
  * on obj apply to mouseover
  */
  function onObjApplyMouseover(){
    isMouseOver = true;
  }
 
  //check if cursor widget is visible
  function isCursorWidgetVisible(){
    var objWidget = jQuery("#uc_custom_cursor_elementor_f40fb90[data-cursor='cursor-2']");
    
    if(objWidget.is(":visible") == false)
      return(false);
    else
      return(true);
  }
 
  var isVisible = isCursorWidgetVisible();
 
  setTimeout(function(){
     if(isVisible == false)
      return(false);
  }, 500);
  
      if (matchMedia('(pointer:fine)').matches) {
    
    var ue_outer_cursor = document.querySelector('#uc_custom_cursor_elementor_f40fb90 .cursor__ball--big');
    var ue_inner_cursor = document.querySelector('#uc_custom_cursor_elementor_f40fb90 .cursor__ball--small');
    var ue_hoverables = document.querySelectorAll('a,button,input,select,textarea');
    let cursorTimeout = 0;
   
    
    // Event Listeners for both mouse and touch events
    document.body.addEventListener('mousemove', ueOnMouseMove);
    document.body.addEventListener('touchmove', ueOnTouchMove);
    document.body.addEventListener('mouseleave', ueOnMouseLeave);
    document.body.addEventListener('mouseenter', ueOnMouseEnter);   
   
    
    // Move the cursor with mouse
    function ueOnMouseMove(e) {
      cursorTimeout = 0;
      moveCursor(e.clientX, e.clientY);
    }

    // Move the cursor with touch
    function ueOnTouchMove(e) {
      const touch = e.touches[0];
      if (touch) {
        moveCursor(touch.clientX, touch.clientY);
      }
    }

    // Move the cursor to a specific position
    function moveCursor(x, y) {
            TweenMax.to(ue_inner_cursor, 0, {
        x: x - 0.5,
        y: y - 0.5
      })
    }

    // Hover an element
    
    // Add class "cursor-inactive" when mouse leaves the page and remove when mouse is in page
    function ueOnMouseLeave(e) {
      if (e.clientY <= 0 || e.clientX <= 0 || (e.clientX >= window.innerWidth || e.clientY >= window.innerHeight)) {
        ueCursorOutPage();
      }
    }
    function ueOnMouseEnter() {
      ueCursorInPage();
    }
    // Hide the cursor
    function ueCursorOutPage() {
      objCustomCursor.addClass("cursor-inactive");
    }
    // Show the cursor
    function ueCursorInPage() {
      objCustomCursor.removeClass("cursor-inactive");
    }
   
 
  }else{
    objCustomCursor.hide();
  };
     
// End cursor-2: Custom Cursor


// Start cursor-3: Custom Cursor
// End cursor-3: Custom Cursor
    	
}if(jQuery("#uc_custom_cursor_elementor_f40fb90").length && !jQuery("#uc_custom_cursor_elementor_f40fb90").parents('[data-elementor-type="popup"]').length) uc_custom_cursor_elementor_f40fb90_start();
	jQuery( document ).on( 'elementor/popup/show', (event, id, objPopup) => {
	if(objPopup.$element.has(jQuery("#uc_custom_cursor_elementor_f40fb90")).length) uc_custom_cursor_elementor_f40fb90_start()});
});
			
//# sourceURL=ue_script_custom_cursor-js-after
