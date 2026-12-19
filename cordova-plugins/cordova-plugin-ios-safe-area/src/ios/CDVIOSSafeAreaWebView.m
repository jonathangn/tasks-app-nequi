#import "CDVIOSSafeAreaWebView.h"
#import <TargetConditionals.h>
#import <WebKit/WebKit.h>

@implementation CDVIOSSafeAreaWebView

- (void)pluginInitialize
{
    NSNotificationCenter *center = [NSNotificationCenter defaultCenter];
    [center addObserver:self
               selector:@selector(applyFullScreenWebViewLayout:)
                   name:CDVViewDidLayoutSubviewsNotification
                 object:nil];
    [center addObserver:self
               selector:@selector(applyFullScreenWebViewLayout:)
                   name:CDVViewDidAppearNotification
                 object:nil];
    [self applyFullScreenWebViewLayout:nil];
}

- (void)dealloc
{
    [[NSNotificationCenter defaultCenter] removeObserver:self];
}

- (void)applyFullScreenWebViewLayout:(NSNotification *)notification
{
#if TARGET_OS_IOS && !TARGET_OS_MACCATALYST
    UIView *webView = self.webView;
    UIView *containerView = self.viewController.view;

    if (!webView || !containerView) {
        return;
    }

    // cordova-ios 8 deja el WebView limitado por las safe areas en iPhone.
    // Se extiende al área completa de la ventana y se desactiva el ajuste
    // automático de insets; Ionic compensa con viewport-fit=cover y env().
    if (webView.translatesAutoresizingMaskIntoConstraints) {
        webView.autoresizingMask = UIViewAutoresizingFlexibleWidth | UIViewAutoresizingFlexibleHeight;
        if (!CGRectEqualToRect(webView.frame, containerView.bounds)) {
            webView.frame = containerView.bounds;
        }
    }

    if ([webView isKindOfClass:[WKWebView class]]) {
        UIScrollView *scrollView = ((WKWebView *)webView).scrollView;
        scrollView.contentInsetAdjustmentBehavior = UIScrollViewContentInsetAdjustmentNever;
        scrollView.contentInset = UIEdgeInsetsZero;
        scrollView.scrollIndicatorInsets = UIEdgeInsetsZero;
    }
#endif
}

@end
