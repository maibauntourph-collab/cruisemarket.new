import { useQuery } from '@tanstack/react-query';
import { useRoute } from 'wouter';
import { apiRequest } from '@/lib/queryClient';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { MapPin, Link as LinkIcon, ExternalLink } from 'lucide-react';
import { useCruiseTranslations } from '@/hooks/useCruiseTranslations';

interface Blogger {
  id: string;
  name: string;
  country: string;
  bio?: string;
  profileImage?: string;
  isActive: boolean;
  socialLinks?: {
    instagram?: string;
    youtube?: string;
    tiktok?: string;
    blog?: string;
  };
}

interface Blog {
  id: string;
  bloggerId: string;
  title: string;
  excerpt?: string;
  content: string;
  images?: string[];
  relatedCruises?: string[];
  isPublished: boolean;
  createdAt: string;
}

export default function BloggerProfilePage() {
  const [match, params] = useRoute('/blogger/:id');
  const bloggerId = match ? params?.id : null;
  const { translateUI } = useCruiseTranslations();

  const { data: blogger, isLoading: bloggerLoading } = useQuery<Blogger>({
    queryKey: [`/api/bloggers/${bloggerId}`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/bloggers/${bloggerId}`);
      return res.json();
    },
  });

  const { data: blogs = [], isLoading: blogsLoading } = useQuery<Blog[]>({
    queryKey: [`/api/blogs?blogger=${bloggerId}`],
    queryFn: async () => {
      const res = await apiRequest('GET', `/api/blogs?blogger=${bloggerId}`);
      return res.json();
    },
  });

  if (!bloggerId || bloggerLoading) {
    return <div className="py-8 text-center">{translateUI('로딩 중...', 'Loading...')}</div>;
  }

  if (!blogger) {
    return <div className="py-8 text-center text-muted-foreground">{translateUI('블로거를 찾을 수 없습니다', 'Blogger not found')}</div>;
  }

  return (
    <div className="space-y-8 py-8 max-w-4xl mx-auto px-4">
      {/* Blogger Profile */}
      <Card>
        <CardHeader>
          <div className="flex gap-4">
            {blogger.profileImage && (
              <img
                src={blogger.profileImage}
                alt={blogger.name}
                className="w-24 h-24 rounded-full object-cover"
              />
            )}
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-2">
                <CardTitle className="text-2xl">{blogger.name}</CardTitle>
                {blogger.isActive && (
                  <Badge variant="default">{translateUI('Active', '활성')}</Badge>
                )}
              </div>
              <div className="flex items-center gap-2 text-muted-foreground mb-3">
                <MapPin className="w-4 h-4" />
                <span>{blogger.country}</span>
              </div>
              <p className="text-sm text-muted-foreground max-w-2xl">{blogger.bio}</p>
            </div>
          </div>
        </CardHeader>

        {blogger.socialLinks && (
          <CardContent>
            <div className="flex gap-2 flex-wrap">
              {Object.entries(blogger.socialLinks).map(([platform, url]) => (
                url && (
                  <a
                    key={platform}
                    href={url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1 bg-secondary hover:bg-secondary/80 rounded text-sm transition-colors"
                    data-testid={`link-${platform}`}
                  >
                    <LinkIcon className="w-3 h-3" />
                    {platform}
                    <ExternalLink className="w-3 h-3" />
                  </a>
                )
              ))}
            </div>
          </CardContent>
        )}
      </Card>

      {/* Blogger's Blogs */}
      <div>
        <h2 className="text-2xl font-bold mb-4">{translateUI('Latest Articles', '최신 기사')}</h2>
        {blogsLoading ? (
          <div className="text-center text-muted-foreground">{translateUI('Loading...', '로딩 중...')}</div>
        ) : blogs.length === 0 ? (
          <div className="text-center text-muted-foreground">{translateUI('No articles yet', '아직 기사가 없습니다')}</div>
        ) : (
          <div className="grid gap-4">
            {blogs.map((blog) => (
              <Card key={blog.id} data-testid={`blog-card-${blog.id}`}>
                <CardHeader>
                  <CardTitle className="text-lg">{blog.title}</CardTitle>
                  <CardDescription className="text-xs">
                    {new Date(blog.createdAt).toLocaleDateString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {blog.excerpt && <p className="text-sm text-muted-foreground">{blog.excerpt}</p>}
                  {blog.images && blog.images.length > 0 && (
                    <div className="flex gap-2 overflow-x-auto">
                      {blog.images.map((img, idx) => (
                        <img
                          key={idx}
                          src={img}
                          alt={`Blog image ${idx}`}
                          className="h-20 w-32 object-cover rounded"
                        />
                      ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
