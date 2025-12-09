import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { Bell, CheckCircle2, Trash2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export function NotificationsPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);

  // Queries
  const { data: notifications, isLoading } = trpc.notifications.getNotifications.useQuery();
  const { data: unreadCount } = trpc.notifications.getUnreadCount.useQuery();

  // Mutations
  const markAsReadMutation = trpc.notifications.markAsRead.useMutation({
    onSuccess: () => {
      toast.success("Notificação marcada como lida");
    },
  });

  const markAllAsReadMutation = trpc.notifications.markAllAsRead.useMutation({
    onSuccess: () => {
      toast.success("Todas as notificações marcadas como lidas");
    },
  });

  // Auto-refresh notifications
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      // Refresh notifications
    }, 5000);

    return () => clearInterval(interval);
  }, [autoRefresh]);

  const unreadNotifications = notifications?.filter((n) => n.isRead === "N") || [];
  const readNotifications = notifications?.filter((n) => n.isRead === "S") || [];

  return (
    <div className="relative">
      {/* Notification Bell Button */}
      <Button
        variant="ghost"
        size="icon"
        onClick={() => setIsOpen(!isOpen)}
        className="relative"
      >
        <Bell className="h-5 w-5" />
        {unreadCount && unreadCount > 0 && (
          <span className="absolute top-0 right-0 h-5 w-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center font-bold">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </Button>

      {/* Notifications Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-12 w-96 bg-background border border-border rounded-lg shadow-lg z-50">
          <Card className="border-0 shadow-none">
            <CardHeader className="border-b border-border pb-3">
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle className="text-base">Notificações</CardTitle>
                  <CardDescription>
                    {unreadCount && unreadCount > 0
                      ? `${unreadCount} não lida${unreadCount > 1 ? "s" : ""}`
                      : "Sem notificações não lidas"}
                  </CardDescription>
                </div>
                {unreadCount && unreadCount > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => markAllAsReadMutation.mutate()}
                    disabled={markAllAsReadMutation.isPending}
                  >
                    Marcar tudo
                  </Button>
                )}
              </div>
            </CardHeader>

            <CardContent className="p-0 max-h-96 overflow-y-auto">
              {isLoading ? (
                <div className="p-4 text-center text-muted-foreground">
                  Carregando notificações...
                </div>
              ) : notifications && notifications.length > 0 ? (
                <div>
                  {/* Unread Notifications */}
                  {unreadNotifications.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-muted/50 text-sm font-semibold text-foreground">
                        Não Lidas
                      </div>
                      {unreadNotifications.map((notification) => (
                        <div
                          key={notification.id}
                          className="px-4 py-3 border-b border-border hover:bg-muted/30 transition-colors"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-1">
                              <div className="h-2 w-2 rounded-full bg-accent"></div>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-foreground">
                                {notification.title}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(notification.createdAt).toLocaleDateString("pt-BR")}{" "}
                                {new Date(notification.createdAt).toLocaleTimeString("pt-BR", {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() =>
                                markAsReadMutation.mutate({ notificationId: notification.id })
                              }
                              disabled={markAsReadMutation.isPending}
                              className="flex-shrink-0"
                            >
                              <CheckCircle2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {/* Read Notifications */}
                  {readNotifications.length > 0 && (
                    <div>
                      <div className="px-4 py-2 bg-muted/50 text-sm font-semibold text-foreground">
                        Lidas
                      </div>
                      {readNotifications.map((notification) => (
                        <div
                          key={notification.id}
                          className="px-4 py-3 border-b border-border hover:bg-muted/30 transition-colors opacity-60"
                        >
                          <div className="flex items-start gap-3">
                            <div className="mt-1">
                              <CheckCircle2 className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-medium text-sm text-foreground">
                                {notification.title}
                              </p>
                              <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                                {notification.message}
                              </p>
                              <p className="text-xs text-muted-foreground mt-2">
                                {new Date(notification.createdAt).toLocaleDateString("pt-BR")}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <div className="p-8 text-center text-muted-foreground">
                  <Bell className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>Nenhuma notificação</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      )}

      {/* Close on outside click */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
}
